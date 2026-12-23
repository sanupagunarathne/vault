// @vitest-environment jsdom
import { test, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Plans } from "./Plans";
import { entry } from "./data";
test("budget warnings exclude transfers", () => {
  const day = "2026-03-01";
  const rows = ["expense", "transfer", "budget"].map((kind) => ({
    ...entry(kind, day),
    amount: kind === "budget" ? 100 : 80,
  }));
  render(
    <Plans
      budget
      day={day}
      rows={rows}
      money={String}
      open={() => {}}
      save={async () => {}}
    />,
  );
  expect(screen.getByText(/80% · Remaining 20/).textContent).toContain(
    "Warning",
  );
});
