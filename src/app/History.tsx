"use client";
import { useEffect, useState } from "react";
import { z } from "zod";
const plan = z.object({
  id: z.number(),
  minutes: z.number(),
  blocks: z.number(),
});
type Plan = z.infer<typeof plan>;

export function History({ minutes }: { minutes: number | null }) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/plans", {
          signal: controller.signal,
        });
        if (!response.ok) throw Error("History unavailable");
        const rows = z.array(plan).parse(await response.json());
        if (!controller.signal.aborted) setPlans(rows);
      } catch {
        if (!controller.signal.aborted)
          setError("Could not load recent plans.");
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    void load();
    return () => {
      controller.abort();
    };
  }, []);
  async function save() {
    if (busy || minutes === null) return;
    setBusy(true);
    try {
      const response = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ minutes }),
      });
      if (!response.ok) throw Error("Save failed");
      const saved = plan.parse(await response.json());
      setPlans((previous) => [saved, ...previous].slice(0, 5));
      setError("");
    } catch {
      setError("Could not save this plan. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        disabled={busy || minutes === null}
        onClick={() => {
          void save();
        }}
      >
        Save plan
      </button>
      {error && <p role="alert">{error}</p>}
      <h2>Recent plans</h2>
      <div aria-live="polite">
        {plans.length === 0 ? (
          busy ? (
            "Loading…"
          ) : (
            "No saved plans yet."
          )
        ) : (
          <ol>
            {plans.map((p) => (
              <li key={p.id}>
                {p.minutes} min · {p.blocks}{" "}
                {p.blocks === 1 ? "block" : "blocks"}
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}
