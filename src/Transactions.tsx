import { Copy, Pencil, RotateCcw, ArrowLeftRight } from "lucide-react";
import { Button } from "./components/ui/button";
import { csv, download } from "./support";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { entry, minor, type Entry } from "./data";
import { decimal, kinds, type Actions } from "./ledger";
import type { Save } from "./Auth";
export function Modal({
  close,
  children,
}: {
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="float-right" onClick={close} aria-label="Close">
        ×
      </button>
      {children}
    </dialog>
  );
}
export const categories = [
  "Food",
  "Transport",
  "Education",
  "Housing",
  "Utilities",
  "Health",
  "Shopping",
  "Entertainment",
  "Mobile & internet",
  "Subscriptions",
  "Gifts",
  "Family",
  "Technology",
  "Personal care",
  "Business",
  "Other",
];
export function Editor({
  rows,
  money,
  seed,
  save,
  close,
  day,
}: { seed: Entry; save: Save; close: () => void } & Actions) {
  const [error, msg] = useState(""),
    [busy, wait] = useState(false);
  const k = seed.kind,
    d = seed.details;
  const label =
    (
      {
        received: "income",
        opening: "account",
        allocate: "allocation",
        withdraw: "withdrawal",
        move: "reserve transfer",
        deploy: "investment",
        expected: "expected income",
        void: "reversal",
      } as Record<string, string>
    )[k] || k;
  const accounts = rows
    .filter((r) => r.kind === "opening")
    .map((r) => r.account);
  const [source, setSource] = useState(seed.account || accounts[0]);
  const [target, setTarget] = useState(
    seed.destination || accounts.find((x) => x !== source),
  );
  const [linked, link] = useState(seed.related);
  const expense = rows.find((r) => r.kind === "expense" && r.id === linked);
  const field = (
    title: string,
    name: string,
    value = d[name],
    choices?: string[],
    required = false,
  ) => (
    <label>
      {title}
      {choices ? (
        <select name={name} defaultValue={value} required={required}>
          {choices.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      ) : (
        <input name={name} defaultValue={value} required={required} />
      )}
    </label>
  );
  return (
    <Modal close={close}>
      <h2>
        {k === "void"
          ? "Reverse entry"
          : (seed.replaces ? "Correct " : "New ") + label}
      </h2>
      {seed.replaces &&
        rows
          .filter((r) => r.id === seed.replaces)
          .map((r) => (
            <p key={r.id}>
              Original · {r.day} · {r.kind} · {r.details.description}{" "}
              {r.account} {money(BigInt(r.amount))}
            </p>
          ))}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          try {
            const {
              amount,
              account = "",
              destination = "",
              fund = "",
              date,
              ack,
              ...details
            } = Object.fromEntries(new FormData(e.currentTarget)) as Record<
              string,
              string
            >;
            const item = {
              ...entry(k, date, details),
              id: seed.id,
              replaces: seed.replaces,
              related: linked,
              account: expense?.account || account.trim(),
              destination,
              fund: fund.trim(),
              amount: minor(amount || "0"),
              acknowledged: !!ack,
            };
            if (expense) item.details.category = expense.details.category;
            if (details.until && details.until <= date)
              throw Error("Choose a later end date");
            if (k === "transfer" && account === destination)
              throw Error("Choose a different destination");
            if (k === "refund" && !expense) throw Error("Choose an expense");
            await save([item]);
            close();
          } catch (e) {
            msg(String(e));
          } finally {
            wait(false);
          }
        }}
      >
        {!["category", "void"].includes(k) && (
          <label className="amount-field">
            {["reserve", "goal"].includes(k)
              ? "Target amount (0 for no reserve target)"
              : "Amount"}
            <input
              name="amount"
              inputMode="decimal"
              placeholder="0.00"
              defaultValue={
                seed.amount
                  ? decimal(BigInt(seed.amount)).replaceAll(",", "")
                  : ""
              }
              required
            />
          </label>
        )}
        <label>
          Date
          <input
            type="date"
            name="date"
            defaultValue={seed.day}
            max={
              ["expected", "payment", "budget"].includes(k) ? undefined : day
            }
            required
          />
        </label>
        {k === "opening" && (
          <>
            {field("Account type", "type", d.type, [
              "Cash",
              "Bank savings",
              "Bank current",
              "Digital wallet",
              "Prepaid",
              "Other",
            ])}
            {field("Institution", "institution")}
          </>
        )}
        {k === "opening"
          ? field("New account", "account", "", undefined, true)
          : ["expense", "received", "deploy", "payment", "expected"].includes(
              k,
            ) && field("Account", "account", seed.account, accounts, true)}
        {k === "transfer" && (
          <div className="transfer-fields">
            <label>
              From account
              <select
                required
                name="account"
                value={source}
                onChange={(e) => {
                  if (e.target.value === target) setTarget(source);
                  setSource(e.target.value);
                }}
              >
                {accounts.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              aria-label="Swap accounts"
              onClick={() => {
                setSource(target!);
                setTarget(source);
              }}
            >
              <ArrowLeftRight size={18} />
            </button>
            <label>
              Destination
              <select
                required
                name="destination"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              >
                {accounts
                  .filter((x) => x !== source)
                  .map((x) => (
                    <option key={x}>{x}</option>
                  ))}
              </select>
            </label>
          </div>
        )}
        {k === "refund" && (
          <label>
            Original expense
            <select
              required
              value={linked || ""}
              onChange={(e) => link(e.target.value)}
            >
              <option value="">Select expense</option>
              {rows
                .filter((r) => r.kind === "expense")
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.day} · {r.account} · {r.details.description} ·{" "}
                    {money(BigInt(r.amount))}
                  </option>
                ))}
            </select>
          </label>
        )}
        {["reserve", "goal"].includes(k) && (
          <>
            {field("Fund name", "fund", seed.fund, undefined, true)}
            <label>
              Suggested allocation %
              <input
                name="rate"
                type="number"
                min="0"
                max="100"
                defaultValue="0"
              />
            </label>
            <label>
              Target date
              <input name="targetDate" type="date" />
            </label>
          </>
        )}
        {["allocate", "deploy", "withdraw", "move"].includes(k) &&
          field(
            "Fund",
            "fund",
            seed.fund,
            rows
              .filter(
                (r) =>
                  r.kind === "reserve" || (r.kind === "goal" && k !== "deploy"),
              )
              .map((r) => r.fund),
            true,
          )}
        {k === "move" &&
          field(
            "To fund",
            "target",
            d.target,
            rows
              .filter((r) => ["reserve", "goal"].includes(r.kind))
              .map((r) => r.fund),
            true,
          )}
        {k === "received" &&
          field("Category", "category", d.category, [
            "Pocket money",
            "Family allowance",
            "Salary",
            "Freelancing",
            "Gifts",
            "Other",
          ])}
        {["expense", "category", "budget", "payment"].includes(k) && (
          <>
            {field(
              "Category",
              "category",
              d.category,
              k === "category"
                ? undefined
                : [
                    ...new Set([
                      ...(k === "budget" ? [""] : []),
                      ...categories,
                      ...rows
                        .filter((r) => r.kind === "category")
                        .map((r) => r.details.category),
                    ]),
                  ],
              k !== "budget",
            )}
          </>
        )}
        {["payment", "expected"].includes(k) &&
          field("Frequency", "frequency", d.frequency, [
            "Once",
            "Weekly",
            "Monthly",
            "Quarterly",
            "Yearly",
          ])}
        {k === "budget" && (
          <>
            <label>
              End (exclusive, defaults to one month)
              <input type="date" name="until" defaultValue={d.until} />
            </label>
            <label>
              Warn at %
              <input
                name="warning"
                type="number"
                min="1"
                max="100"
                defaultValue={d.warning || 80}
              />
            </label>
          </>
        )}
        {field("Description", "description")}
        <details>
          <summary>More details</summary>
          {field("Merchant or source", "merchant")}
          {field("Payment method", "method")}
          {field("Tags (comma separated)", "tags")}
          {field("Notes", "notes")}
        </details>
        {(error.toLowerCase().includes("shortfall") || seed.acknowledged) && (
          <label>
            <input name="ack" type="checkbox" /> Record despite a funding
            shortfall if this has already occurred. Reserves stay protected.
          </label>
        )}
        <p role="alert">{error}</p>
        <div className="confirm-row">
          <button type="button" disabled={busy} onClick={close}>
            Cancel
          </button>
          <Button disabled={busy}>
            {busy ? "Saving…" : "Confirm " + label}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
export function Ledger({
  rows,
  open,
  money,
}: { rows: Entry[] } & Pick<Actions, "open" | "money">) {
  const [min, low] = useState(""),
    [max, high] = useState("");
  const [query, search] = useState(""),
    [kind, filter] = useState(""),
    [sort, order] = useState("Newest"),
    [limit, more] = useState(50);
  const list = rows
    .filter(
      (r) =>
        r.kind !== "profile" &&
        (!min || r.amount >= minor(min.replace(/\.$/, ""))) &&
        (!max || r.amount <= minor(max.replace(/\.$/, ""))) &&
        (!kind || r.kind === kind) &&
        [r.account, r.destination, r.fund, r.kind, ...Object.values(r.details)]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Largest"
        ? b.amount - a.amount
        : (sort === "Newest" ? 1 : -1) * b.day.localeCompare(a.day),
    );
  return (
    <section>
      <div className="tools">
        <input
          placeholder="Search merchant, category, tags…"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select aria-label="Type" onChange={(e) => filter(e.target.value)}>
          <option value="">All types</option>
          {[...new Set([...kinds, ...rows.map((r) => r.kind)])].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <select aria-label="Order" onChange={(e) => order(e.target.value)}>
          <option>Newest</option>
          <option>Oldest</option>
          <option>Largest</option>
        </select>
        <details>
          <summary>Amount range</summary>
          {[min, max].map((v, i) => (
            <input
              key={i}
              className="max-w-32"
              placeholder={i ? "Max amount" : "Min amount"}
              value={v}
              onChange={(e) => {
                try {
                  if (e.target.value) minor(e.target.value.replace(/\.$/, ""));
                  (i ? high : low)(e.target.value);
                  e.target.setCustomValidity("");
                } catch {
                  e.target.setCustomValidity("Use a valid decimal amount");
                  e.target.reportValidity();
                }
              }}
            />
          ))}
        </details>
        <button onClick={() => download("selection.csv", csv(list))}>
          CSV
        </button>
      </div>
      {!list.length && <p>No matching entries</p>}
      {list.slice(0, limit).map((r) => (
        <details key={r.id}>
          <summary className="line">
            <span>{r.day}</span>
            <b>
              {r.details.description ||
                r.details.merchant ||
                r.fund ||
                r.account ||
                r.details.category}
            </b>
            <span>{r.details.category}</span>
            <span>
              {r.account}
              {r.destination && " → " + r.destination}
            </span>
            <span className={r.kind}>{r.kind}</span>
            <b>{money(BigInt(r.amount))}</b>
          </summary>
          <p>
            {r.id} · {Object.values(r.details).filter(Boolean).join(" · ")}{" "}
            {r.related}
          </p>
          <EntryActions row={r} open={open} />
        </details>
      ))}
      {list.length > limit && (
        <button onClick={() => more(limit + 50)}>Show more</button>
      )}
    </section>
  );
}

export function EntryActions({
  row: r,
  open,
}: {
  row: Entry;
  open: Actions["open"];
}) {
  if (["opening", "reserve", "goal", "void"].includes(r.kind)) return null;
  return (
    <div className="entry-actions">
      <button onClick={() => open(r.kind, r, true)}>
        <Pencil size={16} />
        Edit
      </button>
      {["expense", "received", "transfer"].includes(r.kind) && (
        <button
          onClick={() =>
            open(r.kind, {
              account: r.account,
              destination: r.destination,
              amount: r.amount,
              details: r.details,
            })
          }
        >
          <Copy size={16} />
          Repeat
        </button>
      )}
      <button className="expense" onClick={() => open("void", r, true)}>
        <RotateCcw size={16} />
        Reverse
      </button>
    </div>
  );
}
