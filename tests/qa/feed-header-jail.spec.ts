import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("jail header icon opens the jail directly and returns to feed", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, "A");
  await page.addStyleTag({ content: "nextjs-portal { display:none !important; }" });
  if ((await page.locator(".feed-main-header").count()) === 0) {
    await page.getByRole("button", { name: "Feed", exact: true }).click();
  }

  const jailButton = page.getByRole("button", { name: /is in jail\. Open friendship jail/ });
  await expect(jailButton).toBeVisible({ timeout: 15000 });
  await expect(jailButton.locator("[data-feed-jail-status]")).toHaveCSS("background-color", "rgb(251, 98, 91)");
  await jailButton.click();
  await expect(page.getByRole("button", { name: "Leave jail" })).toBeVisible();
  const jail = page.locator(".circle-jail-screen");
  await expect(jail.getByRole("heading", { name: /is in jail\./i })).toBeVisible();
  await expect(jail.getByText("Because he didn't pick up the calls.")).toBeVisible();
  await expect(jail.getByText("Preview inmate", { exact: true })).toHaveCount(0);
  await expect(jail.getByText("PRISONER", { exact: true })).toHaveCount(0);
  await expect(jail.locator(".jail-prisoner [aria-label$='smiling face']")).toBeVisible();
  await expect(jail.locator(".jail-prisoner [aria-label$='default avatar']")).toHaveCount(0);
  await expect(page.getByText("SENTENCED", { exact: false })).toBeHidden({ timeout: 10000 });
  await expect(jail.locator(".circle-jail-cell")).toBeVisible();
  for (const action of ["note", "rose", "paper", "hug", "bars", "react"]) {
    await expect(jail.getByRole("button", { name: action, exact: true })).toBeVisible();
  }
  const cellBox = (await jail.locator(".circle-jail-cell").boundingBox())!;
  const dockBox = (await jail.locator(".jail-dock").boundingBox())!;
  expect(cellBox.y + cellBox.height).toBeLessThan(dockBox.y);
  const legsBox = (await jail.locator(".jail-prisoner .court-stickman-inner > div:last-child").boundingBox())!;
  const nameBox = (await jail.locator(".jail-prisoner-name").boundingBox())!;
  expect(nameBox.y).toBeGreaterThanOrEqual(legsBox.y + legsBox.height + 4);
  const tokenColors = await jail.locator(".jail-object-token").evaluateAll((tokens) =>
    tokens.map((token) => getComputedStyle(token).color),
  );
  expect(new Set(tokenColors).size).toBe(1);
  await page.screenshot({ path: `.tmp/feed-jail-${page.viewportSize()!.width}.png` });
  await jail.getByRole("button", { name: "note", exact: true }).click();
  await expect(jail.getByText("Pin a note to the wall")).toBeVisible();
  await jail.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Leave jail" }).click();
  await expect(page.locator(".feed-main-header")).toBeVisible();
  await expect(page.getByRole("button", { name: "Leave jail" })).toHaveCount(0);
});
