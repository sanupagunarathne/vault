import { analyze } from "./analysis";
import { position, sum, fundBalance, investment, type Actions } from "./ledger";
import { Cards } from "./Dashboard";
export function Position({ rows, money, day }: Actions) {
  const p = position(rows),
    invest = investment(rows),
    stats = analyze(rows, day, 20000n);
  const portions = [p.spendable, invest, p.reserved - invest];
  return (
    <>
      <small>Current · all accounts</small>
      <Cards
        money={money}
        values={{
          Spendable: p.spendable,
          "Liquid balance": p.liquid,
          Investments: invest,
          Savings: p.reserved - invest,
        }}
      />
      {p.spendable >= 0n && p.liquid > 0n && (
        <div
          className="flex overflow-hidden rounded-full mb-4"
          aria-label="Spendable, investments and savings"
        >
          {portions.map((v, i) => (
            <div
              key={i}
              style={{
                height: 6,
                width: Number((v * 10000n) / p.liquid) / 100 + "%",
                background: ["var(--accent)", "var(--blue)", "#b998ff"][i],
              }}
            />
          ))}
        </div>
      )}
      {stats.velocity !== null && stats.velocity > 0n && (
        <p>
          28-day daily spend {money(stats.velocity)} · Estimated runway{" "}
          {String((p.spendable > 0n ? p.spendable : 0n) / stats.velocity)} days
          at this rate
        </p>
      )}
      {p.spendable < 0n && (
        <p role="alert">
          Funding shortfall {money(-p.spendable)}. Review withdrawals or add
          received funds.
        </p>
      )}
    </>
  );
}
export function Funds(a: Actions) {
  const { rows, open, money } = a;
  return (
    <>
      <Position {...a} />
      <div className="tools">
        {["reserve", "goal", "allocate", "withdraw", "deploy", "move"].map(
          (k) => (
            <button key={k} onClick={() => open(k)}>
              {
                (
                  {
                    reserve: "+ Reserve",
                    goal: "+ Savings goal",
                    allocate: "Set money aside",
                    withdraw: "Withdraw",
                    deploy: "Record investment",
                    move: "Move funds",
                  } as Record<string, string>
                )[k]
              }
            </button>
          ),
        )}
      </div>
      {rows
        .filter((r) => ["reserve", "goal"].includes(r.kind))
        .map((r) => {
          const entries = rows.filter((e) => e.fund === r.fund),
            p = { ...position(entries), reserved: fundBalance(rows, r.fund) },
            rate = BigInt(r.details.rate || 0);
          const last = rows.find((e) => e.kind === "received");
          const proposal = last ? (BigInt(last.amount) * rate) / 100n : 0n;
          return (
            <section key={r.id}>
              <small>
                {r.kind} · {r.details.targetDate}
              </small>
              <h2>{r.fund}</h2>
              <Cards
                money={money}
                values={{
                  Protected: p.reserved,
                  Target: BigInt(r.amount),
                  Contributions: sum(entries, "allocate"),
                  Withdrawals: sum(entries, "withdraw"),
                  Deployed: p.deployed,
                }}
              />
              {!!r.amount && (
                <progress
                  className="w-full"
                  max={r.amount}
                  value={Number(p.reserved)}
                />
              )}
              {proposal > 0n && (
                <button
                  onClick={() =>
                    open("allocate", { fund: r.fund, amount: Number(proposal) })
                  }
                >
                  Review {String(rate)}% of latest receipt · {money(proposal)}
                </button>
              )}
            </section>
          );
        })}
    </>
  );
}
