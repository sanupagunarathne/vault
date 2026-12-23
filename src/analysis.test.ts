import { test, expect } from "vitest";
import { entry } from "./data";
import { shift, analyze } from "./analysis";
test("rolling evaluation excludes future and gates sparse history", () => {
  const day = "2026-06-01",
    rows = Array.from({ length: 56 }, (_, i) => ({
      ...entry("expense", shift(day, -i)),
      amount: 100,
    }));
  expect(analyze([], day, 50n).velocity).toBeNull();
  expect(analyze(rows, day, 50n).errors).toEqual([0n, 0n]);
  rows[0].amount = 10000;
  expect(analyze(rows, day, 50n).anomalies).toHaveLength(1);
});
import { comparison, projection } from "./analysis";
test("leap month comparison and scheduled runway", () => {
  const day = "2024-03-31",
    rows = [
      entry("opening", "2024-01-01"),
      ...Array.from({ length: 30 }, (_, i) => ({
        ...entry("expense", shift(day, -i)),
        amount: 100,
      })),
      { ...entry("payment", day, { frequency: "Once" }), amount: 200 },
    ];
  expect(comparison(rows, day)).toEqual({
    days: 29,
    current: 2800n,
    previous: 0n,
  });
  expect(projection(rows, day, 1000n).scenarios["100%"]).toBe("8");
});
