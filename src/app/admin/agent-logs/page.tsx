import { requireAdmin } from "@/lib/admin/guard";

type AgentLog = {
  id: string;
  created_at: string;
  user_id: string | null;
  guest_key: string | null;
  messages: { role: string; content: string }[];
  response: string;
  tools_used: { name: string; args: string }[];
};

export default async function AdminAgentLogsPage() {
  const { supabase } = await requireAdmin();

  const { data, error } = await supabase
    .from("agent_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) console.error("[admin] agent logs failed:", error);

  const logs = (data ?? []) as AgentLog[];

  // resolve user emails in one query
  const userIds = [...new Set(logs.map((l) => l.user_id).filter(Boolean))] as string[];
  const emails = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email")
      .in("id", userIds);
    for (const p of profiles ?? []) emails.set(p.id, p.email);
  }

  return (
    <div>
      <h1 className="mb-2 font-serif text-3xl font-semibold tracking-tight">
        Agent logs{" "}
        <span className="text-lg text-stone-400">(latest {logs.length})</span>
      </h1>
      <p className="mb-6 text-sm text-stone-500">
        Every conversation with Sol, including which tools were called.
      </p>

      {logs.length === 0 ? (
        <div className="rounded-3xl bg-white p-12 text-center ring-1 ring-stone-100">
          <p className="font-serif text-lg font-semibold">No conversations yet</p>
          <p className="mt-1 text-sm text-stone-500">
            Chats with Sol will be recorded here for your review.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {logs.map((log) => {
            const lastUserMsg =
              [...log.messages].reverse().find((m) => m.role === "user")?.content ?? "";
            return (
              <li key={log.id}>
                <details className="group rounded-2xl bg-white ring-1 ring-stone-100 open:shadow-md open:shadow-stone-200/50">
                  <summary className="flex cursor-pointer list-none items-center gap-4 p-4">
                    <span
                      aria-hidden
                      className="text-stone-300 transition-transform group-open:rotate-90"
                    >
                      ▸
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{lastUserMsg}</p>
                      <p className="mt-0.5 text-xs text-stone-400">
                        {new Date(log.created_at).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {" · "}
                        {log.user_id
                          ? (emails.get(log.user_id) ?? "user")
                          : "guest"}
                        {" · "}
                        {log.messages.length}{" "}
                        {log.messages.length === 1 ? "message" : "messages"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap justify-end gap-1">
                      {log.tools_used.length === 0 ? (
                        <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-500">
                          no tools
                        </span>
                      ) : (
                        log.tools_used.map((t, i) => (
                          <span
                            key={i}
                            className="rounded-full bg-bronze/10 px-2.5 py-1 text-xs font-medium text-bronze"
                          >
                            {t.name}
                          </span>
                        ))
                      )}
                    </div>
                  </summary>

                  <div className="border-t border-stone-100 p-4">
                    <div className="flex flex-col gap-2">
                      {log.messages.map((m, i) => (
                        <div
                          key={i}
                          className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${
                            m.role === "user"
                              ? "self-end bg-stone-900 text-white"
                              : "self-start bg-stone-100 text-stone-800"
                          }`}
                        >
                          {m.content}
                        </div>
                      ))}
                      {log.response && (
                        <div className="max-w-[85%] self-start whitespace-pre-wrap rounded-2xl bg-emerald-50 px-4 py-2 text-sm text-stone-800 ring-1 ring-emerald-100">
                          {log.response}
                        </div>
                      )}
                    </div>

                    {log.tools_used.length > 0 && (
                      <div className="mt-4 rounded-xl bg-stone-50 p-3">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-stone-400">
                          Tool calls
                        </p>
                        <ul className="space-y-1.5">
                          {log.tools_used.map((t, i) => (
                            <li key={i} className="font-mono text-xs text-stone-600">
                              <span className="font-semibold text-bronze">{t.name}</span>
                              ({t.args})
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
