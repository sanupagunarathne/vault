import { lazy, Suspense, useState } from "react";
import { totals, position, decimal, sum, type Actions } from "./ledger";
import { Cards, grouped } from "./Dashboard";
import { csv, download } from "./support";
import { shift } from "./analysis";
import { Ledger } from "./Transactions";
const Chart = lazy(() => import("./Chart"));
export function Reports({ scope, ...a }: Actions & { scope: string }) {
  const { rows, money } = a,
    t = totals(rows);
  const [mode, set] = useState("Monthly spending");
  const periods = [...new Set(rows.map((r) => r.day))].sort();
  const byDate = new Map<string, typeof rows>();
  for (const r of rows) {
    if (!byDate.has(r.day)) byDate.set(r.day, []);
    byDate.get(r.day)!.push(r);
  }
  let available = 0n,
    reserved = 0n;
  const history: [string, bigint][] = [],
    funds: [string, bigint][] = [],
    velocity: [string, bigint][] = [];
  for (const d of periods) {
    const delta = position(byDate.get(d)!);
    available += delta.spendable;
    reserved += delta.reserved;
    history.push([d, available]);
    funds.push([d, reserved]);
    let gross = 0n;
    for (let i = 0; i < 7; i++)
      gross += sum(byDate.get(shift(d, -i)) || [], "expense");
    velocity.push([d, gross / 7n]);
  }
  const charts: Record<string, [string, bigint][]> = {
    "Monthly spending": grouped(rows, (r) => r.day.slice(0, 7)),
    "Weekly spending": grouped(rows, (r) =>
      shift(r.day, -((new Date(r.day).getUTCDay() + 6) % 7)),
    ),
    "Annual spending": grouped(rows, (r) => r.day.slice(0, 4)),
    Categories: grouped(rows, (r) => r.details.category),
    Merchants: grouped(rows, (r) => r.details.merchant).sort((a, b) =>
      Number(b[1] - a[1]),
    ),
    "Cash flow": [
      ["Received", t.received],
      ["Net expenses", t.net],
    ],
    "Reserve activity": [
      ["Contributed", sum(rows, "allocate")],
      ["Withdrawn", sum(rows, "withdraw")],
      ["Deployed", sum(rows, "deploy")],
    ],
    "Spendable change since start": history,
    "Reserve change since start": funds,
    "Trailing seven-day gross average": velocity,
  };
  const data = charts[mode];
  return (
    <>
      <p>{scope}</p>
      <Cards
        money={money}
        values={{
          Gross: t.gross,
          Net: t.net,
          Received: t.received,
          Flow: t.flow,
        }}
      />
      <section>
        <h2>{mode}</h2>
        <select
          aria-label="Report"
          value={mode}
          onChange={(e) => set(e.target.value)}
        >
          {Object.keys(charts).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        {data.length ? (
          <Suspense fallback="Loading chart…">
            <Chart rows={rows} money={money} values={data} />
          </Suspense>
        ) : (
          <p>No activity for this selection.</p>
        )}
        {data.map(([k, n]) => (
          <p key={k} className="pair">
            {k}
            <b>{money(n)}</b>
          </p>
        ))}
        <p>
          Changes use only selected entries, starting from zero. Spending is net
          of refunds unless marked gross.
        </p>
        <button onClick={() => download("report.csv", csv(rows))}>
          Export CSV
        </button>
        <button
          onClick={() =>
            download(
              "summary.csv",
              [
                "Gross,Net,Received,Flow",
                [t.gross, t.net, t.received, t.flow]
                  .map((n) => decimal(n).replaceAll(",", ""))
                  .join(","),
              ].join("\r\n"),
            )
          }
        >
          Summary CSV
        </button>
        <button onClick={() => window.print()}>Print / PDF</button>
      </section>
      <Ledger {...a} />
    </>
  );
}
