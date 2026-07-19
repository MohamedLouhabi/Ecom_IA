"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/cart/cart-provider";
import { formatPrice } from "@/lib/format";
import type { CartPayload } from "@/lib/types";

type ProductCard = {
  name: string;
  slug: string;
  priceCents: number;
  image: string | null;
  stock: number;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  products?: ProductCard[];
};

const SUGGESTIONS = [
  "A gift under $50",
  "Something for my home office",
  "Help me upgrade my workouts",
];

const WELCOME =
  "Hi, I'm Sol, your Solstice assistant. Tell me what you're looking for and I'll find it in our collection.";

export function ChatWidget() {
  const { sync } = useCart();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, open]);

  async function send(text: string) {
    const trimmed = text.trim().slice(0, 2000);
    if (!trimmed || busy) return;

    const history = [...messages, { role: "user" as const, content: trimmed }];
    // assistant placeholder that streaming fills in
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);

    const patchAssistant = (fn: (m: ChatMessage) => ChatMessage) =>
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = fn(next[next.length - 1]);
        return next;
      });

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // send text-only history (last 12 turns) — cards stay client-side
          messages: history.slice(-12).map(({ role, content }) => ({ role, content })),
        }),
      });

      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        patchAssistant((m) => ({
          ...m,
          content: data.error ?? "The assistant hit a snag. Please try again.",
        }));
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          let event: {
            type: string;
            delta?: string;
            products?: ProductCard[];
            cart?: CartPayload | null;
            message?: string;
          };
          try {
            event = JSON.parse(line);
          } catch {
            continue;
          }
          if (event.type === "text" && event.delta) {
            patchAssistant((m) => ({ ...m, content: m.content + event.delta }));
          } else if (event.type === "products" && event.products) {
            patchAssistant((m) => ({
              ...m,
              products: [...(m.products ?? []), ...event.products!].slice(0, 6),
            }));
          } else if (event.type === "cart") {
            sync(event.cart ?? null);
          } else if (event.type === "error") {
            patchAssistant((m) => ({
              ...m,
              content: m.content || event.message || "Please try again.",
            }));
          }
        }
      }

      patchAssistant((m) =>
        m.content || m.products?.length
          ? m
          : { ...m, content: "Sorry, I lost my train of thought. Try again?" },
      );
    } catch {
      patchAssistant((m) => ({
        ...m,
        content: m.content || "The assistant hit a snag. Please try again.",
      }));
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  return (
    <>
      {/* launcher */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close shop assistant" : "Ask Sol, our shop assistant"}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-stone-900 text-white shadow-xl shadow-stone-900/25 transition-all hover:scale-105 hover:bg-stone-700 active:scale-95"
      >
        {open ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12c0 4.4-4 8-9 8-1.1 0-2.2-.2-3.2-.5L4 21l1.6-3.8A7.6 7.6 0 0 1 3 12c0-4.4 4-8 9-8s9 3.6 9 8Z" />
          </svg>
        )}
      </button>

      {/* panel */}
      <div
        aria-hidden={!open}
        className={`fixed bottom-24 right-5 z-40 flex w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-3xl bg-white shadow-2xl shadow-stone-900/20 ring-1 ring-stone-200/70 transition-all duration-300 ${
          open
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-4 opacity-0"
        }`}
        style={{ height: "min(560px, calc(100vh - 8.5rem))" }}
        role="dialog"
        aria-label="Shop assistant chat"
      >
        <header className="border-b border-stone-100 bg-cream px-5 py-4">
          <p className="font-serif text-lg font-semibold">Sol</p>
          <p className="text-xs text-stone-500">
            Your Solstice shopping assistant
          </p>
        </header>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          <Bubble role="assistant">{WELCOME}</Bubble>

          {messages.length === 0 && (
            <div className="flex flex-wrap gap-2 pl-1">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => void send(s)}
                  disabled={busy}
                  className="rounded-full bg-stone-100 px-3.5 py-2 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-200 disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className="space-y-2">
              {(m.content || m.role === "user") && (
                <Bubble role={m.role}>
                  {m.content ||
                    (busy && i === messages.length - 1 ? <TypingDots /> : "")}
                </Bubble>
              )}
              {!m.content && m.role === "assistant" && busy && i === messages.length - 1 && !m.products?.length && null}
              {m.products && m.products.length > 0 && (
                <div className="space-y-2 pl-1">
                  {m.products.map((p) => (
                    <Link
                      key={p.slug}
                      href={`/products/${p.slug}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-3 rounded-2xl bg-white p-2.5 ring-1 ring-stone-200/80 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-stone-200/60"
                    >
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                        {p.image && (
                          <Image
                            src={p.image}
                            alt={p.name}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-stone-900">
                          {p.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          {formatPrice(p.priceCents)}
                          {p.stock === 0 && " · out of stock"}
                        </p>
                      </div>
                      <span aria-hidden className="pr-1 text-stone-300">→</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={onSubmit}
          className="flex items-center gap-2 border-t border-stone-100 p-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about our products…"
            aria-label="Message the shop assistant"
            maxLength={2000}
            className="flex-1 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-sm outline-none transition-all placeholder:text-stone-400 focus:border-stone-400 focus:ring-2 focus:ring-stone-200"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-900 text-white transition-all hover:bg-stone-700 disabled:opacity-40"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12 14-7-4 7 4 7-14-7Z" />
            </svg>
          </button>
        </form>
      </div>
    </>
  );
}

function Bubble({
  role,
  children,
}: {
  role: "user" | "assistant";
  children: React.ReactNode;
}) {
  return (
    <div className={`flex ${role === "user" ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          role === "user"
            ? "rounded-br-md bg-stone-900 text-white"
            : "rounded-bl-md bg-stone-100 text-stone-800"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex gap-1" aria-label="Sol is typing">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="h-1.5 w-1.5 animate-bounce rounded-full bg-stone-400"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}
