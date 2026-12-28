import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  for (const [role, label, width] of [
    ["ADMIN", "Administrator", 1440],
    ["TEACHER", "O‘qituvchi", 375],
    ["STUDENT", "O‘quvchi", 390],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 950 } });
    page.setDefaultTimeout(65000);
    page.on("pageerror", (e) => console.error(e.message.slice(0, 200)));
    await page.goto("http://localhost:3000/uz");
    await page.getByText(label, { exact: true }).first().click();
    await page.waitForURL("**/dashboard");
    await page.locator(".metrics").waitFor();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: "/tmp/" + role + ".png" });
    const get = () =>
      page.evaluate(async () => await (await fetch("/api/data")).json());
    const post = (payload) =>
      page.evaluate(
        async (data) =>
          (
            await fetch("/api/data", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(data),
            })
          ).status,
        payload,
      );
    const d = await get();
    assert.equal(d.role, role);
    if (role === "ADMIN") {
      const { date, room, groupId, time } = d.meetings[0];
      assert.equal(
        await post({ op: "meeting", date, room, groupId, time }),
        409,
      );
    }
    if (role !== "ADMIN")
      assert.equal(
        await post({
          op: "course",
          level: "A",
          uz: "a",
          en: "a",
          ru: "a",
          price: 1,
        }),
        403,
      );
    if (role === "STUDENT") assert.equal(d.users.length, 1);
    if (role === "TEACHER") {
      await page.goto("http://localhost:3000/uz/attendance");
      const button = page.locator(".marks button").first();
      await button.click();
      await page.locator(".marks .PRESENT").first().waitFor();
      await page.reload();
      await page.locator(".marks .PRESENT").first().waitFor();
      await page.screenshot({ path: "/tmp/marks.png" });
    }
    console.log(
      role,
      "OK",
      await page.evaluate(() => document.documentElement.scrollWidth),
    );
    await page.close();
  }
} finally {
  await browser.close();
}
