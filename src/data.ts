import { cloud } from "./cloud";
import { z } from "zod";
export type Entry = {
  id: string;
  kind: string;
  day: string;
  amount: number;
  account: string;
  destination: string;
  fund: string;
  details: Record<string, string>;
  replaces?: string;
  related?: string;
  acknowledged?: boolean;
  created_at?: string;
};
export function today(zone = "Asia/Colombo") {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(
    new Date(),
  );
}
export function minor(value: string) {
  if (
    !z
      .string()
      .regex(/^\d{1,13}(\.\d{1,2})?$/)
      .safeParse(value).success
  )
    throw Error("Use up to 13 digits and two decimal places");
  const [whole, frac = ""] = value.split(".");
  return Number(whole + frac.padEnd(2, "0"));
}
export function entry(
  kind: string,
  day: string,
  details: Entry["details"] = {},
): Entry {
  return {
    kind,
    id: crypto.randomUUID(),
    day,
    details,
    amount: 0,
    account: "",
    destination: "",
    fund: "",
  };
}
export async function load() {
  const rows: Entry[] = [];
  for (;;) {
    const { data, error } = await cloud!
      .from("journal")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + 499);
    if (error) throw Error(error.message);
    if (!data.length) return rows;
    rows.push(...data);
  }
}
export async function post(rows: Entry[]) {
  const { error } = await cloud!
    .from("journal")
    .insert(rows, { defaultToNull: false });
  if (error)
    throw Error(
      error.message + " · Refresh before retrying an uncertain submission.",
    );
}
export const themes = [
  "Twilight",
  "Obsidian Emerald",
  "Midnight Sapphire",
  "Graphite Copper",
  "Carbon Violet",
  "Arctic Silver",
  "Deep Ocean",
];
