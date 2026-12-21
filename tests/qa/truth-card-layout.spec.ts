import { test, expect } from "@playwright/test";
import { signIn } from "./helpers";

test("inspect Truth conversation sizing on mobile", async ({ page }, info) => {
  await signIn(page, "A");
  await page.locator("html").evaluate(el => el.style.setProperty("--safe-area-top", "44px"));
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole("button", { name: "Play", exact: true }).evaluate((el: HTMLButtonElement) => el.click());
  await page.getByRole("button", { name: /Filter cards:/ }).click();
  await page.getByRole("button", { name: "Truths", exact: true }).click();
  const card = page.locator('.truth-card-slide[data-truth-card-active="true"] .pop-truth-card-shell').first();
  await expect(card).toBeVisible();
  await page.waitForTimeout(800);
  console.log(info.project.name, await card.evaluate(el => {
    const question = el.querySelector(".text-card-declaration p")!;
    const answer = el.querySelector(".pop-truth-answer-card")!;
    const area = el.querySelector(".pop-truth-vote-area")!;
    return {question: question?.textContent, questionFont: question && getComputedStyle(question).fontSize,
      answerFont: answer && getComputedStyle(answer.querySelector("[data-truth-answer-text]")!).fontSize,
      gap: answer && area ? area.getBoundingClientRect().top-answer.getBoundingClientRect().bottom : null,
      cardHeight:el.getBoundingClientRect().height};
  }));
  await page.screenshot({path: `.tmp/play-dares-ui/${info.project.name}-truth.png`});
});
