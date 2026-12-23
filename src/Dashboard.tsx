import { lazy, Suspense } from "react";
import { totals, type Actions, type Money } from "./ledger";
import type { Entry } from "./data";
import { Link } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowRight,
  Wallet,
  ShoppingBag,
  Plus,
  ArrowLeftRight,
} from "lucide-react";
import { position } from "./ledger";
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
export function Dashboard({ selected, ...a }: Actions & { selected: Entry[] }) {
  const t = totals(selected),
    p = position(a.rows);
  const entries = selected
    .filter(
      (r) =>
        ![
          "budget",
          "category",
          "payment",
          "expected",
          "goal",
          "reserve",
        ].includes(r.kind),
    )
    .slice(0, 5);
  const groups = grouped(selected, (r) => r.details.category).sort((a, b) =>
    Number(b[1] - a[1]),
  );
  const peak = groups.reduce((max, [, n]) => (n > max ? n : max), 1n);
  return (
    <>
      <section className="balance">
        <div>Available to spend</div>
        <h2>{a.money(p.spendable)}</h2>
        <div className="balance-info">
          <div>
            All accounts<b>{a.money(p.liquid)}</b>
          </div>
          <div>
            Set aside<b>{a.money(p.reserved)}</b>
          </div>
        </div>
        {p.spendable < 0n && (
          <p role="alert">
            Reserved funds exceed your balance. Review your reserves.
          </p>
        )}
      </section>
      <div className="quick">
        <button className="primary" onClick={() => a.open("expense")}>
          <Plus /> Add expense
        </button>
        <button onClick={() => a.open("received")}>
          <ArrowDownLeft /> Add income
        </button>
        <button onClick={() => a.open("transfer")}>
          <ArrowLeftRight /> Transfer
        </button>
      </div>
      <div className="split overview">
        <section className="recent">
          <div className="pair">
            <h2>Recent activity</h2>
            <Link to="/transactions">
              View all <ArrowRight size={15} />
            </Link>
          </div>
          {entries.length === 0 && <p>No transactions in this period.</p>}
          {entries.map((r) => {
            const income = ["received", "refund"].includes(r.kind);
            const Icon = income
              ? ArrowDownLeft
              : r.kind === "expense"
                ? ShoppingBag
                : r.kind === "transfer"
                  ? ArrowLeftRight
                  : Wallet;
            return (
              <Link
                to="/transactions"
                key={r.id}
                className={"activity " + r.kind}
              >
                <i>
                  <Icon size={18} />
                </i>
                <div>
                  {r.details.description ||
                    r.details.merchant ||
                    r.details.category ||
                    r.fund ||
                    (r.kind === "opening" ? "Opening balance" : r.kind)}
                  <small>
                    {r.account ||
                      (r.kind === "allocate" ? "Set aside" : r.kind)}{" "}
                    {r.destination && " → " + r.destination} · {r.day}
                  </small>
                </div>
                <b>
                  {income ? "+" : r.kind === "expense" ? "−" : ""}
                  {a.money(BigInt(r.amount))}
                </b>
              </Link>
            );
          })}
        </section>
        <section className="spending">
          <h2>Cash flow</h2>
          <p className="pair">
            Income<b className="received">{a.money(t.received)}</b>
          </p>
          <p className="pair">
            Expenses after refunds<b className="expense">{a.money(t.net)}</b>
          </p>
          <p className="pair">
            Net change<b>{a.money(t.flow)}</b>
          </p>
          {groups.length > 0 && <h2>Top categories</h2>}
          {groups.slice(0, 3).map(([k, n]) => (
            <div key={k}>
              <p className="pair">
                {k}
                <b>{a.money(n)}</b>
              </p>
              <div className="bar">
                <div
                  style={{
                    width: Number(((n > 0n ? n : 0n) * 100n) / peak) + "%",
                  }}
                />
              </div>
            </div>
          ))}
          {selected.some((r) => r.kind === "expense") && (
            <details>
              <summary>Daily spending chart</summary>
              <Suspense fallback="Loading chart…">
                <Chart rows={selected} money={a.money} />
              </Suspense>
            </details>
          )}
        </section>
      </div>
    </>
  );
}
