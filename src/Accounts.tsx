import { useState } from "react";
import { minor } from "./data";
import { totals, type Actions } from "./ledger";
import { Ledger } from "./Transactions";
export function Accounts(a: Actions) {
  const [actual, set] = useState<Record<string, string>>({});
  return (
    <>
      <div className="tools">
        <button className="primary" onClick={() => a.open("opening")}>
          + Account
        </button>
        <button onClick={() => a.open("transfer")}>Transfer</button>
      </div>
      {a.rows
        .filter((r) => r.kind === "opening")
        .map((r) => {
          const balance = totals(a.rows, r.account).liquid,
            input = actual[r.id];
          let result = "";
          if (input)
            try {
              result =
                "Difference · " + a.money(BigInt(minor(input)) - balance);
            } catch {
              result = "Check amount";
            }
          return (
            <section key={r.id}>
              <small>
                {r.details.type || "Liquid account"} · {r.details.institution}
              </small>
              <h2>
                {r.account}　{a.money(balance)}
              </h2>
              <p>
                Opened {r.day} · {a.money(BigInt(r.amount))}
              </p>
              <div className="entry-actions">
                <button
                  onClick={() => a.open("expense", { account: r.account })}
                >
                  + Expense
                </button>
                <button
                  onClick={() => a.open("received", { account: r.account })}
                >
                  + Income
                </button>
              </div>
              <details>
                <summary>Reconcile against statement</summary>
                <label>
                  Statement balance
                  <input
                    placeholder="Enter actual balance"
                    value={input || ""}
                    onChange={(e) => set({ ...actual, [r.id]: e.target.value })}
                  />
                </label>
                <output>{result}</output>
              </details>
              <details>
                <summary>Account activity</summary>
                <Ledger
                  {...a}
                  rows={a.rows.filter((x) =>
                    [x.account, x.destination].includes(r.account),
                  )}
                />
              </details>
            </section>
          );
        })}
    </>
  );
}
