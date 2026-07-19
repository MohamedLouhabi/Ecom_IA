"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // detail stays in the console/server logs; the user sees a calm page
    console.error("[app] render error:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-bronze">
        A small hiccup
      </p>
      <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
        Something went wrong
      </h1>
      <p className="mt-3 text-stone-500">
        It&apos;s not you. Something on our side stumbled. Try again, or head
        back to the collection.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <button
          onClick={reset}
          className="rounded-full bg-stone-900 px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-stone-700"
        >
          Try again
        </button>
        <a
          href="/"
          className="rounded-full px-7 py-3 text-sm font-medium text-stone-600 ring-1 ring-stone-200 transition-colors hover:bg-white"
        >
          Back home
        </a>
      </div>
    </div>
  );
}
