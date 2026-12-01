import { expect, test } from "@playwright/test";
import { keyIssue, login, resetData } from "./helpers";

test.describe.configure({ mode: "serial" });
test.beforeAll(() => resetData());

test("hour meter on slips gives liters per hour in the machine report", async ({ page }) => {
  await login(page, "store");
  await keyIssue(page, { book: "71", doc: "1", date: "2026-11-10", machine: "HM-1", liters: "30", hours: "1000" });
  await keyIssue(page, { book: "71", doc: "2", date: "2026-11-15", machine: "HM-1", liters: "40", hours: "1010" });
  await keyIssue(page, { book: "71", doc: "3", date: "2026-11-20", machine: "HM-1", liters: "50", hours: "1025" });
  await keyIssue(page, { book: "71", doc: "4", date: "2026-11-20", machine: "HM-2", liters: "20", hours: "500" });
  await expect(page.getByRole("cell", { name: "500", exact: true })).toBeVisible(); // the slip page shows the reading

  await page.goto("/machine-report?month=2026-11");
  await expect(page.getByRole("columnheader", { name: "ลิตร/ชม." })).toBeVisible();
  // 1000 → 1025 = 25 hours; fuel after the first reading = 40 + 50 = 90 → 3.60 liters an hour
  const hm1 = page.getByRole("row").filter({ has: page.getByRole("cell", { name: "HM-1", exact: true }) });
  await expect(hm1).toContainText("1,000 → 1,025");
  await expect(hm1).toContainText("3.60");
  const hm2 = page.getByRole("row").filter({ has: page.getByRole("cell", { name: "HM-2", exact: true }) });
  await expect(hm2).toContainText("เลขไมล์ไม่พอคำนวณ");

  const arrow = hm1.getByRole("button", { name: /ดูแต่ละครั้งที่เติมของ HM-1/ });
  if ((await arrow.getAttribute("aria-expanded")) !== "true") await arrow.click(); // the biggest machine opens by itself
  await expect(page.getByRole("cell", { name: "1,010", exact: true })).toBeVisible();

  const res = await page.request.get("/machine-report/export?from=2026-11-01&to=2026-11-30");
  expect(res.status()).toBe(200);
});
