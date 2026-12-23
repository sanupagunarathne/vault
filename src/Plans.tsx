import { useState } from "react";
import { entry, type Entry } from "./data";
import { totals, type Actions } from "./ledger";
import { advance } from "./support";
import type { Save } from "./Auth";
export function Plans({
  rows,
  money,
  day,
  open,
  save,
  budget = false,
  brief = false,
}: Actions & { save: Save; budget?: boolean; brief?: boolean }) {
  const [error, msg] = useState("");
  async function settle(r: Entry, paid: boolean) {
    if (
      !confirm(
        (paid ? "Post " : "Skip ") +
          r.details.description +
          " · " +
          money(BigInt(r.amount)) +
          "?",
      )
    )
      return;
    const next = r.details.frequency !== "Once";
    const change = next
      ? {
          ...entry(r.kind, advance(r.day, r.details.frequency), r.details),
          amount: r.amount,
          account: r.account,
          replaces: r.id,
        }
      : { ...entry("void", day), replaces: r.id };
    try {
      await save(
        paid
          ? [
              {
                ...entry(
                  r.kind === "payment" ? "expense" : "received",
                  day,
                  r.details,
                ),
                account: r.account,
                amount: r.amount,
                related: r.id,
              },
              change,
            ]
          : [change],
      );
      msg("");
    } catch (e) {
      msg(String(e));
    }
  }
  const list = rows
    .filter((r) =>
      budget ? r.kind === "budget" : ["expected", "payment"].includes(r.kind),
    )
    .sort((a, b) => a.day.localeCompare(b.day));
  return (
    <section>
      <h2>{budget ? "Spending limits" : "Upcoming & overdue"}</h2>
      {!brief &&
        (budget ? ["budget"] : ["payment", "expected"]).map((k) => (
          <button key={k} onClick={() => open(k)}>
            + {k}
          </button>
        ))}
      <p role="alert">{error}</p>
      {!list.length && <p>No plans yet</p>}
      {list.slice(0, brief ? 3 : undefined).map((r) => {
        const end = r.details.until || advance(r.day, "Monthly");
        const used = totals(
          rows.filter(
            (x) =>
              x.day >= r.day &&
              x.day < end &&
              (!r.details.category ||
                x.details.category === r.details.category),
          ),
        ).net;
        const ratio = r.amount ? (used * 100n) / BigInt(r.amount) : 0n;
        return (
          <article key={r.id}>
            <small>
              {r.day} · {r.kind} · {r.account} {r.details.frequency}
            </small>
            <h2>
              {r.details.description} {r.details.category} ·{" "}
              {money(BigInt(r.amount))}
            </h2>
            {budget ? (
              <p>
                Used {money(used)} · {ratio.toString()}% · Remaining{" "}
                {money(BigInt(r.amount) - used)} ·{" "}
                {Math.max(0, (Date.parse(end) - Date.parse(day)) / 86400000)}{" "}
                days left{" "}
                {ratio >= BigInt(r.details.warning || 80) && " · Warning"}
              </p>
            ) : (
              <>
                <p>
                  {r.day < day
                    ? "Overdue"
                    : r.day === day
                      ? "Due today"
                      : "Upcoming"}
                </p>
                {!brief && (
                  <>
                    <button onClick={() => settle(r, true)}>
                      {r.kind === "payment" ? "Mark paid" : "Mark received"}
                    </button>
                    <button onClick={() => settle(r, false)}>Skip</button>
                  </>
                )}
              </>
            )}
            {!brief && (
              <button onClick={() => open("void", r, true)}>Cancel plan</button>
            )}
          </article>
        );
      })}
    </section>
  );
}
