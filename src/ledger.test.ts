import { expect, test } from "vitest";
import { entry, minor } from "./data";
import { active, totals } from "./ledger";
export const row = (kind: string, n: number) => ({
  ...entry(kind, "2026-01-01"),
  account: "Cash",
  amount: n * 100,
  destination: kind === "transfer" ? "Bank" : "",
});
test("opening, income, expenses, transfer and refund", () => {
  const rows = [row("opening", 10000)];
  expect(totals(rows)).toMatchObject({
    liquid: 1000000n,
    received: 0n,
    net: 0n,
  });
  rows.push(row("received", 5000));
  expect(totals(rows).received).toBe(500000n);
  rows.push(row("expense", 450), row("transfer", 2000));
  expect(totals(rows, "Bank").liquid).toBe(200000n);
  expect(totals(rows, "Cash").liquid).toBe(1255000n);
  rows.push(row("refund", 100));
  expect(totals(rows)).toMatchObject({
    liquid: 1465000n,
    net: 35000n,
    received: 500000n,
  });
});
test("corrections, precision", () => {
  const old = row("expense", 100);
  expect(
    totals(active([old, { ...row("expense", 10), replaces: old.id }])).net,
  ).toBe(1000n);
  expect(minor("0.01")).toBe(1);
  expect(() => minor("1.002")).toThrow();
});
import { position } from "./ledger";
test("protected reserves and deployment", () => {
  const rows = [
    row("opening", 10000),
    row("received", 5000),
    row("allocate", 3000),
  ];
  expect(position(rows)).toMatchObject({
    liquid: 1500000n,
    spendable: 1200000n,
    reserved: 300000n,
  });
  rows.push(row("expense", 450), row("transfer", 2000));
  expect(position(rows).spendable).toBe(1155000n);
  rows.push(row("withdraw", 500));
  expect(position(rows).spendable).toBe(1205000n);
  rows.push(row("deploy", 1000));
  expect(position(rows)).toEqual({
    liquid: 1355000n,
    reserved: 150000n,
    spendable: 1205000n,
    deployed: 100000n,
  });
  expect(totals(rows).net).toBe(45000n);
});
import { fundBalance } from "./ledger";
test("move does not change spendable", () => {
  const rows = [
    { ...row("allocate", 30), fund: "A" },
    { ...row("move", 10), fund: "A", details: { target: "B" } },
  ];
  expect(fundBalance(rows, "A")).toBe(2000n);
  expect(fundBalance(rows, "B")).toBe(1000n);
  expect(position(rows).reserved).toBe(3000n);
});
