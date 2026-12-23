import { lazy, Suspense } from "react";
import { totals, type Actions, type Money } from "./ledger";
import type { Entry } from "./data";
import { Ledger } from "./Transactions";
const Chart = lazy(() => import("./Chart"));
export function Cards({
  values,
  money,
}: {
  values: Record<string, bigint>;
  money: Money;
}) {
  return (
    <div className="cards">
      {Object.entries(values).map(([k, n]) => (
        <article key={k}>
          <small>{k}</small>
          <h2 className={n < 0 ? "expense" : ""}>{money(n)}</h2>
        </article>
      ))}
    </div>
  );
}
export function grouped(rows: Entry[], key: (r: Entry) => string) {
  const groups = new Map<string, bigint>();
  for (const r of rows)
    if (["expense", "refund"].includes(r.kind)) {
      const k = key(r) || "Other";
      groups.set(
        k,
        (groups.get(k) || 0n) +
          BigInt(r.amount) * (r.kind === "refund" ? -1n : 1n),
      );
    }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}
export function Dashboard({
  selected,
  privateMode,
  ...a
}: Actions & { selected: Entry[]; privateMode: boolean }) {
  const t = totals(selected);
  return (
    <>
      <Cards
        money={a.money}
        values={{
          "Funds received": t.received,
          "Net expenses": t.net,
          "Operating flow": t.flow,
        }}
      />
      <div className="split">
        <section>
          <h2>Daily net spending</h2>
          {!privateMode && selected.some((r) => r.kind === "expense") ? (
            <Suspense fallback="Loading chart…">
              <Chart rows={selected} money={a.money} />
            </Suspense>
          ) : (
            <p>
              {privateMode
                ? "Hidden"
                : "Add an expense to see your daily chart."}
            </p>
          )}
        </section>
        <section>
          <h2>By category</h2>
          {grouped(selected, (r) => r.details.category).map(([k, n]) => (
            <p className="pair" key={k}>
              {k}
              <b>{a.money(n)}</b>
            </p>
          ))}
          <button onClick={() => a.open("expense")}>+ Add expense</button>
        </section>
      </div>
      <div className="recent">
        <h2>Recent activity</h2>
        <Ledger {...a} rows={selected.slice(0, 8)} />
      </div>
    </>
  );
}
