import { useState } from "react";
import { analyze, comparison, projection } from "./analysis";
import { position, sum, type Actions } from "./ledger";
import { Cards } from "./Dashboard";
export function Insights({ rows, money, day }: Actions) {
  const [limit, set] = useState(200);
  const a = analyze(rows, day, BigInt(limit) * 100n),
    p = position(rows);
  const c = comparison(rows, day),
    forecast = projection(rows, day, p.spendable);
  return (
    <>
      <section>
        <h2>First {c.days} days · gross purchases</h2>
        <p>
          This month {money(c.current)} · Previous month{" "}
          {c.previous === null ? "History unavailable" : money(c.previous)}
        </p>
        {forecast.values.map((v) => (
          <p key={v.days}>
            {v.days} days · Daily discretionary average{" "}
            {v.rate === null ? "Insufficient history" : money(v.rate)}
          </p>
        ))}
        {Object.entries(forecast.scenarios).map(([pct, n]) => (
          <p key={pct}>
            Estimated runway at {pct} · {n} days
          </p>
        ))}
        <details>
          <summary>View calculation</summary>Use the last 30 days of spending
          excluding linked payments. Scale by 80%, 100% and 120%, then deduct
          scheduled bills and overdue amounts separately. No future receipts
          included. Requires 7 purchase days and an opening position at the
          beginning of the window. Missing days count as zero.
        </details>
      </section>
      <label>
        Small expense limit (whole units)
        <input
          type="number"
          value={limit}
          min="0"
          onChange={(e) => set(Math.max(0, Math.trunc(+e.target.value)))}
        />
      </label>
      <h2>
        {a.count} purchases · {a.small} small
      </h2>
      <Cards
        money={money}
        values={{
          Average: a.avg,
          Median: a.median,
          "Small purchases": a.micro,
        }}
      />
      <section>
        <h2>Cash runway</h2>
        {a.velocity !== null ? (
          <>
            <p>28-day gross spend per day · {money(a.velocity)}</p>
            {a.velocity > 0n && (
              <p>
                {String((p.spendable > 0n ? p.spendable : 0n) / a.velocity)}{" "}
                full days at this rate
              </p>
            )}
          </>
        ) : (
          <p>Need 28 days of history and 7 spending days in the last 28.</p>
        )}
        {a.errors && a.velocity !== null && a.prior !== null ? (
          <>
            <p>Previous daily average · {money(a.prior)}</p>
            <p>
              Next 7 days estimate ·{" "}
              {money((a.errors[0] < a.errors[1] ? a.week : a.velocity) * 7n)}
            </p>
            <p>
              Daily mean absolute error · 7-day {money(a.errors[0])} / 28-day{" "}
              {money(a.errors[1])}
            </p>
          </>
        ) : (
          <p>
            Forecast needs 56 days of history and 7 spending days in each half.
          </p>
        )}
        <details>
          <summary>View calculation</summary>Gross purchases only. Missing days
          count as zero. Spendable divided by daily average assumes no receipts.
          Forecast uses the trailing mean with lower absolute error over 28
          daily predictions. Missing records can distort estimates.
        </details>
      </section>
      <section>
        <h2>Merchant totals</h2>
        {[...a.shops].map(([name, list]) => (
          <p key={name}>
            {name} · {list.length} purchases · {money(sum(list))}
          </p>
        ))}
        <h2>Possible repeats</h2>
        {a.recurring.map(([name]) => (
          <p key={name}>{name}</p>
        ))}
        <small>
          Last three equal charges, intervals ≥6 days initially and within 3
          days of each other
        </small>
        <h2>Unusual purchases</h2>
        {a.anomalies.map((r) => (
          <p key={r.id}>
            {r.day} · {r.details.description} · {money(BigInt(r.amount))}
          </p>
        ))}
        <small>
          Above twice the median and median + 4 median absolute deviations of
          preceding 10–30 purchases in the same category
        </small>
      </section>
    </>
  );
}
