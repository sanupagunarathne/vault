import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
test("authentication, onboarding, posting, terminal and navigation", async ({
  page,
}) => {
  test.setTimeout(60000);
  const db = new PGlite();
  const uid = crypto.randomUUID();
  await db.exec(
    `create role authenticated;create role anon;create schema auth;grant usage on schema auth to authenticated;create table auth.users(id uuid primary key);insert into auth.users values('${uid}');create function auth.uid() returns uuid language sql as 'select ''${uid}''::uuid';` +
      readFileSync("supabase/migrations/001_vault.sql", "utf8") +
      "set role authenticated;",
  );

  const errors: string[] = [];
  page.on("pageerror", (e) => console.error(e.stack));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("https://vault-test.supabase.co/**", async (route) => {
    const req = route.request();
    if (req.url().includes("/auth/"))
      return route.fulfill({
        json: {
          access_token: "test",
          refresh_token: "test",
          expires_in: 3600,
          token_type: "bearer",
          user: { id: "test" },
        },
      });
    if (req.method() === "POST") {
      try {
        await db.query(
          `insert into journal(id,kind,day,amount,account,destination,fund,details,acknowledged,replaces,related)
select id,kind,day,amount,account,destination,fund,details,coalesce(acknowledged,false),replaces,related from jsonb_populate_recordset(null::journal,$1)`,
          [JSON.stringify(req.postDataJSON())],
        );
      } catch (e) {
        errors.push(String(e));
        return route.fulfill({ status: 400, json: { message: String(e) } });
      }
      return route.fulfill({ status: 201, body: "" });
    }
    const offset = Number(new URL(req.url()).searchParams.get("offset"));
    const { rows } = await db.query(
      "select *,amount::float8 as amount,day::text as day from journal order by created_at desc",
    );
    return route.fulfill({ json: rows.slice(offset) });
  });
  await page.goto("/");
  if (process.env.VAULT_SCREENSHOT) {
    for (const width of [390, 1366]) {
      await page.setViewportSize({ width, height: 820 });
      await page.screenshot({ path: "/tmp/auth" + width + ".png" });
    }
  }
  await page.getByText("Forgot password?").click();
  await expect(
    page.getByRole("button", { name: "Send reset link" }),
  ).toBeVisible();
  await page.getByText("Back to sign in").click();
  await page.getByText("Create an account").click();
  await expect(
    page.getByRole("button", { name: "Create account" }),
  ).toBeVisible();
  await page.getByText("Back to sign in").click();
  await page.getByLabel("Email").fill("test@example.org");
  await page.getByLabel("Password", { exact: true }).fill("dummy-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByLabel("Display name").fill("Test");
  await page.getByLabel("Opening balance").fill("10000");
  await page.getByText("Create workspace").click();
  await expect(page.getByText("LKR 10,000.00").first()).toBeVisible();
  const transfer = page.getByRole("button", { name: "Transfer", exact: true });
  await transfer.click();
  await expect(page.getByText("Add a second account")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.keyboard.press("Control+k");
  await page
    .getByLabel("Command", { exact: true })
    .fill("spent 450 on lunch using cash");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Amount", { exact: true })).toHaveValue(
    "450.00",
  );
  expect((await db.query("select * from journal")).rows).toHaveLength(2);
  await page.getByText("Confirm expense").click();
  await expect(page.getByText("LKR 9,550.00").first()).toBeVisible();
  await page.getByRole("button", { name: "Hide values" }).click();
  await expect(page.getByText("LKR 9,550.00")).toHaveCount(0);
  await page.getByText(/Reveal workspace/).click();
  const more = page.getByRole("button", { name: "More", exact: true });
  for (const width of [1280, 780, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const links = await page.locator("aside a").all();
    expect(links).toHaveLength(9);
    for (const link of links) {
      if (!(await link.isVisible())) await more.click();
      const text = await link.innerText();
      await link.click();
      await expect(page.locator("h1")).toHaveText(text);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
  await page.getByLabel("Theme").selectOption("Deep Ocean");
  await page.getByLabel("Theme").selectOption("Twilight");
  await page.keyboard.press("Control+k");
  await page.getByLabel("Command", { exact: true }).fill("Accounts");
  await page.keyboard.press("Enter");
  await page.getByText("+ Account", { exact: true }).click();
  await page.getByLabel("New account").fill("Bank");
  await page.getByLabel("Amount", { exact: true }).fill("0");
  await page.getByText("Confirm account").click();
  await more.click();
  await page.getByRole("link", { name: "Investment Reserve" }).click();
  await page.getByText("+ Reserve", { exact: true }).click();
  await page.getByLabel("Fund name").fill("CSE");
  await page.getByLabel(/Target amount/).fill("5000");
  await page.getByText("Confirm reserve").click();
  await page.getByText("Set money aside", { exact: true }).click();
  await page.getByLabel("Amount", { exact: true }).fill("3000");
  await page.getByText("Confirm allocation").click();
  await expect(page.getByText("LKR 6,550.00")).toBeVisible();
  await page.getByRole("link", { name: "Transactions", exact: true }).click();
  await page.locator("summary").filter({ hasText: "lunch" }).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Amount", { exact: true }).fill("350");
  await page.getByText("Confirm expense").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "Overview" }).click();
  await expect(page.getByText("LKR 6,650.00")).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: "Changes saved" }),
  ).toBeVisible();
  await page.getByLabel("Dismiss", { exact: true }).click();
  const lunch = page.locator(".activity").filter({ hasText: "lunch" });
  await lunch.click();
  await page.getByRole("button", { name: "Repeat" }).click();
  await expect(page.getByLabel("Amount", { exact: true })).toHaveValue(
    "350.00",
  );
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("LKR 6,650.00")).toBeVisible();
  await transfer.click();
  await expect(page.getByLabel("From account")).toHaveValue("Bank");
  await expect(page.getByLabel("Destination")).toHaveValue("Cash");
  await page.getByLabel("Swap accounts").click();
  await expect(page.getByLabel("From account")).toHaveValue("Cash");
  await expect(page.getByLabel("Destination")).toHaveValue("Bank");
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByText("7 days", { exact: true }).click();
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByLabel("Filter account").selectOption("Bank");
  await expect(lunch).toHaveCount(0);
  await page.getByText("Reset filters").click();
  await expect(lunch).toBeVisible();
  if (process.env.VAULT_SCREENSHOT) {
    await page.waitForTimeout(300);
    await page.screenshot({ path: "/tmp/mobile-home.png" });
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: process.env.VAULT_SCREENSHOT });
  }
  await db.close();
  expect(errors).toEqual([]);
});
