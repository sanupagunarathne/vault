import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 810 } });
  page.on("pageerror", console.error);
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await page.goto("http://localhost:4173");
  await page.getByText("Try a temporary workspace", { exact: false }).click();
  await page.getByLabel("Display name").fill("Visitor", { timeout: 12000 });
  await page.getByLabel("Opening balance").fill("500");
  await page.getByText("Create workspace").click();
  await page.getByText("LKR 500.00").first().waitFor({ timeout: 5000 });
  await page.getByRole("link", { name: "Transactions" }).click();
  await page.waitForURL("**/#/transactions");
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    375,
  );
  await page.reload();
  await page.getByText("Try a temporary workspace", { exact: false }).waitFor();
  console.log("Temporary workspace passed");
} finally {
  await browser.close();
}
