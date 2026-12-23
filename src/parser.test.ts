import { parse } from "./parser";
import { entry } from "./data";
import { expect, test } from "vitest";
test("commands only prepare drafts", () => {
  const day = "2026-02-01",
    rows = ["Cash", "Bank"].map((account) => ({
      ...entry("opening", day),
      account,
    }));
  expect(
    parse("spent 450 on lunch using cash yesterday", rows, day),
  ).toMatchObject({ amount: 45000, day: "2026-01-31", account: "Cash" });
  expect(parse("transfer 2000 from cash to bank", rows, day).destination).toBe(
    "Bank",
  );
  expect(() => parse("received 200 from dad", rows, day)).toThrow();
  expect(() => parse("rm -rf /", rows, day)).toThrow();
});
