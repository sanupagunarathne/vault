import { minor, type Entry } from "./data";
import { shift } from "./analysis";
export function parse(
  input: string,
  rows: Entry[],
  today: string,
): Partial<Entry> & { kind: string } {
  let text = input.trim().toLowerCase();
  const suffix = text.match(/ (yesterday|today|\d{4}-\d\d-\d\d)$/)?.[1];
  const day =
    suffix === "yesterday"
      ? shift(today, -1)
      : suffix && suffix !== "today"
        ? suffix
        : today;
  if (suffix) text = text.slice(0, -suffix.length - 1);
  const match = text.match(
    /^(spent|paid|received|transfer|reserve) (\d+(?:\.\d{1,2})?) (.+)$/,
  );
  if (!match)
    throw Error(
      "Specify an action, amount and description. Try spent 450 on lunch using cash",
    );
  const [, verb, n, tail] = match;
  const accounts = rows
    .filter((r) => r.kind === "opening")
    .map((r) => r.account);
  function find(name: string | undefined, choices = accounts) {
    const value =
      !name && choices.length === 1
        ? choices[0]
        : choices.find((x) => x.toLowerCase() === name);
    if (!value) throw Error("Specify one of " + choices.join(", "));
    return value;
  }
  const common = { day, amount: minor(n) };
  if (verb === "transfer") {
    const [, a, b] = tail.match(/^from (.+) to (.+)$/) || [];
    if (!b) throw Error("Use from account to account");
    return {
      ...common,
      kind: "transfer",
      account: find(a),
      destination: find(b),
    };
  }
  if (verb === "reserve")
    return {
      ...common,
      kind: "allocate",
      fund: find(
        tail.replace(/^for /, ""),
        rows
          .filter((r) => r.kind === "reserve" || r.kind === "goal")
          .map((r) => r.fund),
      ),
    };
  const [description, account] = tail
    .replace(/^(on|for|from) /, "")
    .split(" using ");
  return {
    ...common,
    account: find(account),
    kind: verb === "received" ? "received" : "expense",
    details: {
      description,
      merchant: verb === "received" ? description : "",
      category: /lunch|dinner|food/.test(description)
        ? "Food"
        : description.includes("transport")
          ? "Transport"
          : "Other",
    },
  };
}
