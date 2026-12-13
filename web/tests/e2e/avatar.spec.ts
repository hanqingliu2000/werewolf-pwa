import { expect, test } from "@playwright/test";

test("lobby avatar syncs to other players, survives reload and keeps readiness", async ({ page, browser, baseURL }) => {
  await page.goto("/");
  await page.getByLabel("你的昵称").fill("小林");
  await page.getByRole("button", { name: "创建房间", exact: true }).last().click();
  await page.waitForURL(/\/r\/[A-F0-9]{8}$/);
  const guest = await browser.newPage({ baseURL, viewport: { width: 320, height: 568 } });
  try {
    await guest.goto("/join?room=" + page.url().split("/").pop());
    await guest.getByLabel("你的昵称").fill("阿青");
    await guest.getByRole("button", { name: "加入房间", exact: true }).last().click();
    await guest.getByRole("button", { name: "准备好了" }).click();
    await expect(guest.getByText("取消准备")).toBeVisible();
    await guest.getByLabel("更换头像", { exact: true }).first().click();
    const portraits = guest.locator(".avatar-grid img");
    await expect(portraits).toHaveCount(32);
    await portraits.evaluateAll(images => Promise.all(images.map(img => (img as HTMLImageElement).decode())));
    await guest.getByRole("button", { name: "头像 32" }).click();
    await expect(page.locator(".seat").nth(1).locator("img")).toHaveAttribute("src", "/art/avatar-32.webp");
    await guest.reload();
    await expect(guest.locator(".edit-avatar img")).toHaveAttribute("src", "/art/avatar-32.webp");
    await expect(guest.getByText("取消准备")).toBeVisible();
  } finally { await guest.close(); }
});
