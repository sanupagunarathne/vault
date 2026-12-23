import type { Entry } from "./data";
export function active(rows: Entry[]) {
  const hidden = new Set(rows.map((r) => r.replaces));
  return rows.filter((r) => !hidden.has(r.id) && r.kind !== "void");
}
export function sum(rows: Entry[], kind?: string) {
  return rows.reduce(
    (v, r) => v + (!kind || r.kind === kind ? BigInt(r.amount) : 0n),
    0n,
  );
}
export function totals(rows: Entry[], account = "") {
  const source = account ? rows.filter((r) => r.account === account) : rows;
  const get = (k: string) => sum(source, k);
  const received = get("received"),
    gross = get("expense"),
    net = gross - get("refund"),
    flow = received - net;
  const liquid =
    get("opening") +
    flow -
    get("deploy") -
    get("transfer") +
    sum(
      account ? rows.filter((r) => r.destination === account) : rows,
      "transfer",
    );
  return { received, gross, net, flow, liquid };
}
export function decimal(n: bigint) {
  const v = n < 0n ? -n : n;
  return (
    (n < 0n ? "-" : "") +
    (v / 100n).toLocaleString("en-US") +
    "." +
    String(v % 100n).padStart(2, "0")
  );
}
export const kinds = [
  "expense",
  "received",
  "opening",
  "transfer",
  "refund",
  "category",
];
export type Money = (n: bigint) => string;
export type Actions = {
  rows: Entry[];
  money: Money;
  day: string;
  open: (kind: string, seed?: Partial<Entry>, edit?: boolean) => void;
};
export function position(rows: Entry[]) {
  const reserved =
    sum(rows, "allocate") - sum(rows, "withdraw") - sum(rows, "deploy");
  const liquid = totals(rows).liquid;
  return {
    reserved,
    liquid,
    spendable: liquid - reserved,
    deployed: sum(rows, "deploy"),
  };
}

export function fundBalance(rows: Entry[], fund: string) {
  return (
    position(rows.filter((r) => r.fund === fund)).reserved +
    sum(
      rows.filter((r) => r.details.target === fund),
      "move",
    ) -
    sum(
      rows.filter((r) => r.fund === fund),
      "move",
    )
  );
}
export function investment(rows: Entry[]) {
  return rows
    .filter((r) => r.kind === "reserve")
    .reduce((total, r) => total + fundBalance(rows, r.fund), 0n);
}
