import { useState } from "react";
import type { Actions } from "./ledger";
import { shift } from "./analysis";
import { advance } from "./support";
import { Ledger } from "./Transactions";
export function Calendar(a: Actions) {
  const [month, set] = useState(a.day.slice(0, 7)),
    [picked, pick] = useState(a.day),
    [filter, select] = useState("");
  const first = month + "-01",
    next = advance(first, "Monthly"),
    count = Number(shift(next, -1).slice(-2));
  const events = a.rows.filter(
    (r) => r.kind !== "profile" && (!filter || r.kind === filter),
  );
  const dates = Array.from({ length: count }, (_, i) => shift(first, i));
  const daily = dates.map((d) =>
    events.filter((r) => (r.details.targetDate || r.day) === d),
  );
  const peak = Math.max(1, ...daily.map((x) => x.length));
  return (
    <section>
      <div className="tools">
        <button
          aria-label="Previous month"
          onClick={() => set(shift(first, -1).slice(0, 7))}
        >
          ←
        </button>
        <input
          aria-label="Month"
          type="month"
          value={month}
          onChange={(e) => {
            if (e.target.value) set(e.target.value);
          }}
        />
        <button aria-label="Next month" onClick={() => set(next.slice(0, 7))}>
          →
        </button>
        <button
          onClick={() => {
            set(a.day.slice(0, 7));
            pick(a.day);
          }}
        >
          Today
        </button>
        <select
          aria-label="Event type"
          onChange={(e) => select(e.target.value)}
        >
          <option value="">All events</option>
          {[
            ...new Set(
              a.rows.filter((r) => r.kind !== "profile").map((r) => r.kind),
            ),
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <small key={d}>{d}</small>
        ))}
        {dates.map((date, i) => (
          <button
            key={date}
            aria-label={date + " · " + daily[i].length + " events"}
            aria-pressed={picked === date}
            style={{
              gridColumnStart:
                i === 0 ? new Date(first).getUTCDay() || 7 : undefined,
              background:
                "color-mix(in srgb,var(--accent) " +
                (daily[i].length / peak) * 30 +
                "%, transparent)",
            }}
            className="flex-col items-start"
            onClick={() => pick(date)}
          >
            {i + 1}
            <small>
              {daily[i].length || "·"}{" "}
              {daily[i].some((r) => ["expected", "payment"].includes(r.kind))
                ? "due"
                : ""}
            </small>
          </button>
        ))}
      </div>
      {picked.startsWith(month) && (
        <>
          <div className="pair">
            <h2>{picked}</h2>
            <button
              onClick={() =>
                a.open(picked > a.day ? "payment" : "expense", { day: picked })
              }
            >
              {picked > a.day ? "+ Payment" : "+ Expense"}
            </button>
          </div>
          <Ledger {...a} rows={daily[Number(picked.slice(-2)) - 1]} />
        </>
      )}
    </section>
  );
}
