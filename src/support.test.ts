import { test, expect } from "vitest";
import { advance, csv, restore } from "./support";
import { entry } from "./data";
test("recurrence bounds, export escaping and backup rejection", () => {
  expect(advance("2024-01-31", "Monthly")).toBe("2024-02-29");
  expect(
    csv([entry("expense", "2024-01-01", { description: "=evil" })]),
  ).toContain("'=evil");
  expect(() => restore("[]")).toThrow();
});
test("restore strips source ownership and replays parent before child", () => {
  const rows = ["opening", "profile"].map((kind) => ({
    ...entry(kind, "2024-01-01"),
    acknowledged: false,
    owner: "prior",
  }));
  const restored = restore(JSON.stringify(rows));
  expect(restored[0].kind).toBe("profile");
  expect(restored[0]).not.toHaveProperty("owner");
});
