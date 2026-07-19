import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/server";
import { rateLimit, clientIp } from "@/lib/auth/rate-limit";
import { SYSTEM_PROMPT } from "@/lib/agent/system-prompt";
import { TOOL_DEFINITIONS, executeTool, type AgentEvent } from "@/lib/agent/tools";
import { isSameOrigin } from "@/lib/http/same-origin";

export const maxDuration = 30;

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";
const MAX_TOOL_ROUNDS = 4;

const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(20),
});

type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
};

type ToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

/** Streams newline-delimited JSON events: text / products / cart / done / error. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  }
  if (parsed.data.messages.at(-1)?.role !== "user") {
    return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error("[agent] GROQ_API_KEY is not set");
    return NextResponse.json(
      { error: "The assistant is unavailable right now." },
      { status: 503 },
    );
  }

  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // guests: 10 msgs/hour per IP · logged in: 40 msgs/hour per user
  const allowed = user
    ? await rateLimit(supabase, "agent-user", [user.id], 40, 3600)
    : await rateLimit(supabase, "agent-guest", [clientIp(request)], 10, 3600);
  if (!allowed) {
    return NextResponse.json(
      { error: "You've reached the chat limit for now. Please try again later." },
      { status: 429 },
    );
  }

  // guest identifier for logs: salted hash, never the raw IP
  const guestKey = user
    ? null
    : `ip:${(await import("crypto"))
        .createHash("sha256")
        .update(`${process.env.RATE_LIMIT_SALT}|log|${clientIp(request)}`)
        .digest("hex")
        .slice(0, 32)}`;

  const conversation: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...parsed.data.messages,
  ];
  const toolsUsed: { name: string; args: string }[] = [];
  let responseText = "";

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: object) =>
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));

      // Llama occasionally writes tool calls as text in several shapes;
      // recover the intended call instead of failing the conversation.
      const parseInlineCall = (source: string): { name: string; args: string } | null => {
        let m = source.match(/<function=(\w+)[=>,]?\s*(\{[\s\S]*?\})/);
        if (m) return { name: m[1], args: m[2] };
        m = source.match(
          /"name"\s*:\s*"(\w+)"[\s\S]{0,40}?"(?:arguments|parameters)"\s*:\s*(\{[\s\S]*?\})/,
        );
        if (m) return { name: m[1], args: m[2] };
        return null;
      };

      try {
        let errorRetries = 0;
        for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
          const groqRes = await fetch(GROQ_URL, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: MODEL,
              messages: conversation,
              // last round: force a text answer so we never end on a tool call
              tools: round < MAX_TOOL_ROUNDS ? TOOL_DEFINITIONS : undefined,
              tool_choice: round < MAX_TOOL_ROUNDS ? "auto" : undefined,
              stream: true,
              temperature: 0.6,
              max_tokens: 700,
            }),
          });

          if (!groqRes.ok || !groqRes.body) {
            console.error("[agent] groq error:", groqRes.status, await groqRes.text().catch(() => ""));
            send({ type: "error", message: "The assistant hit a snag. Please try again." });
            break;
          }

          // parse Groq's SSE stream
          const reader = groqRes.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let roundText = "";
          let sentUpTo = 0; // roundText index already streamed to the client
          const toolCalls: ToolCall[] = [];
          // Groq reports model-side failures (e.g. malformed llama tool
          // syntax) as an error event INSIDE a 200 SSE stream
          let streamError: {
            code?: string;
            message?: string;
            failed_generation?: string;
          } | null = null;

          // Llama sometimes leaks tool calls as literal "<function=...>" text.
          // Stream text only up to any such marker (holding back partial
          // prefixes at the tail); leaked calls are executed after the stream.
          const INLINE_MARKER = "<function";
          const flushText = (force = false) => {
            let end = roundText.length;
            const idx = roundText.indexOf(
              INLINE_MARKER,
              Math.max(0, sentUpTo - INLINE_MARKER.length),
            );
            if (idx !== -1) {
              end = Math.min(end, idx);
            } else if (!force) {
              for (let k = INLINE_MARKER.length - 1; k > 0; k--) {
                if (roundText.endsWith(INLINE_MARKER.slice(0, k))) {
                  end = roundText.length - k;
                  break;
                }
              }
            }
            if (end > sentUpTo) {
              send({ type: "text", delta: roundText.slice(sentUpTo, end) });
              sentUpTo = end;
            }
          };

          const handleDelta = (delta: {
            content?: string;
            tool_calls?: {
              index: number;
              id?: string;
              function?: { name?: string; arguments?: string };
            }[];
          }) => {
            if (delta.content) {
              roundText += delta.content;
              flushText();
            }
            for (const tc of delta.tool_calls ?? []) {
              if (!toolCalls[tc.index]) {
                toolCalls[tc.index] = {
                  id: tc.id ?? `call_${tc.index}`,
                  type: "function",
                  function: { name: "", arguments: "" },
                };
              }
              if (tc.id) toolCalls[tc.index].id = tc.id;
              if (tc.function?.name) toolCalls[tc.index].function.name += tc.function.name;
              if (tc.function?.arguments)
                toolCalls[tc.index].function.arguments += tc.function.arguments;
            }
          };

          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              const data = line.trim();
              if (!data.startsWith("data:")) continue;
              const payload = data.slice(5).trim();
              if (payload === "[DONE]") continue;
              try {
                const chunk = JSON.parse(payload);
                if (chunk.error) {
                  streamError = chunk.error;
                  continue;
                }
                const delta = chunk.choices?.[0]?.delta;
                if (delta) handleDelta(delta);
              } catch {
                // ignore malformed keep-alive lines
              }
            }
          }

          const calls = toolCalls.filter(Boolean);

          // Recover a tool call the model wrote as text — either leaked into
          // visible content, or rejected by Groq (tool_use_failed) with the
          // raw attempt preserved in failed_generation.
          let recoveredInline = false;
          if (calls.length === 0 && round < MAX_TOOL_ROUNDS) {
            const parsedCall =
              parseInlineCall(roundText) ??
              (streamError?.failed_generation
                ? parseInlineCall(streamError.failed_generation)
                : null);
            if (parsedCall) {
              calls.push({
                id: `inline_${round}`,
                type: "function",
                function: { name: parsedCall.name, arguments: parsedCall.args },
              });
              recoveredInline = true;
              const cut = roundText.indexOf(INLINE_MARKER);
              if (cut !== -1) roundText = roundText.slice(0, cut).trimEnd();
            }
          }
          if (!recoveredInline) flushText(true); // release any held-back tail

          responseText += roundText;

          if (streamError && calls.length === 0) {
            console.error(
              "[agent] groq stream error:",
              streamError.code,
              streamError.message,
              "| failed_generation:",
              streamError.failed_generation?.slice(0, 400),
            );
            if (errorRetries < 2 && round < MAX_TOOL_ROUNDS) {
              errorRetries++;
              round--; // clean retry — llama tool hiccups are transient
              continue;
            }
            send({ type: "error", message: "The assistant hit a snag. Please try again." });
            break;
          }

          if (calls.length === 0) break; // final answer delivered

          conversation.push({
            role: "assistant",
            content: roundText || null,
            tool_calls: calls,
          });

          for (const call of calls) {
            toolsUsed.push({ name: call.function.name, args: call.function.arguments.slice(0, 500) });
            const { result, event } = await executeTool(
              supabase,
              call.function.name,
              call.function.arguments,
            );
            if (event) send(event as AgentEvent);
            conversation.push({
              role: "tool",
              tool_call_id: call.id,
              content: result,
            });
          }
        }

        send({ type: "done" });
      } catch (err) {
        console.error("[agent] stream threw:", err);
        try {
          send({ type: "error", message: "The assistant hit a snag. Please try again." });
        } catch {
          // stream already closed
        }
      } finally {
        controller.close();
        // log for admin review — never let logging failures surface
        try {
          await supabase.rpc("log_agent_interaction", {
            p_messages: parsed.data.messages,
            p_response: responseText.slice(0, 20000),
            p_tools: toolsUsed,
            p_guest_key: guestKey,
          });
        } catch (err) {
          console.error("[agent] logging failed:", err);
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
