import { expect, test } from "@playwright/test";
import { completeOnboardingIfShown, signIn } from "./helpers";

test("tug hands grip the rail and full crews fit at extreme vote splits", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("mobile-"), "Mobile tug geometry.");
  test.setTimeout(120_000);
  const splits = [50, 90, 10, 100, 0];
  const faces = ["maya", "arjun", "isha", "dev"];
  const people = Array.from({ length: 40 }, (_, index) => ({
    id: `tug-voter-${index}`, name: `Crew ${index + 1}`,
    avatar: `/images/feed-avatars/${faces[index % faces.length]}.webp`,
  }));
  const promises = splits.map((split, index) => ({
    id: `90000000-0000-4000-8000-00000000009${index}`,
    promise: `I will bring the crew together.`, audience: "crew", targetLabel: "the crew",
    maker: { id: "tug-author", name: "Maya" }, status: "open",
    createdAt: new Date().toISOString(), dueAt: new Date(Date.now() + 86400000).toISOString(),
    votes: Object.fromEntries(people.map((person, i) => [person.id, i < split * .4 ? "keep" : "break"])),
    voters: Object.fromEntries(people.map(person => [person.id, person])), comments: [],
  }));
  await page.route("**/api/drama/feed**", route => route.fulfill({ json: {
    ok: true, predictions: [], deals: [], rumours: [], customs: [], promises,
  } }));
  await signIn(page, "A");
  await completeOnboardingIfShown(page);
  await page.addStyleTag({ content: "nextjs-portal { display:none!important }" });
  await page.locator('nav[aria-label="Primary navigation"]:visible').getByRole("button", { name: "Play", exact: true }).click();
  for (const [index, split] of splits.entries()) {
    const card = page.locator(`[data-text-card-id="${promises[index].id}"]`);
    await card.scrollIntoViewIfNeeded();
    const stage = card.locator(".promise-tug-stage");
    await expect(stage.locator(".promise-tug-figures")).toHaveAttribute("data-pulling", "true");
    await expect(stage.locator(".promise-tug-figures")).toHaveAttribute("data-split", String(split));
    // Four real profiles plus the original figure on each nonempty side.
    await expect(stage.locator(".promise-tug-person--voter img")).toHaveCount(split === 0 || split === 100 ? 4 : 8);
    const measurements = await stage.evaluate(async element => {
      const animation = element.getAnimations().find(item => (item as CSSAnimation).animationName === "promiseSharedPull")!;
      animation.pause();
      const samples: Array<{ handDistance: number; headsFit: boolean; crewGap: number; minorityWidth: number }> = [];
      for (const time of [0, 500, 1000, 1500, 2000, 2500]) {
        animation.currentTime = time;
        await new Promise(requestAnimationFrame);
        const bar = element.querySelector(".promise-tug-rope")!.getBoundingClientRect();
        const heads = Array.from(element.querySelectorAll(".chat-stickman-head"), node => node.getBoundingClientRect());
        const arms = Array.from(element.querySelectorAll(".chat-presence-arm"), node => node.getBoundingClientRect());
        const widths = Array.from(element.querySelectorAll(".promise-tug-rope > div"), node => node.getBoundingClientRect().width / bar.width);
        const left = element.querySelector(".promise-tug-team--keep")!.getBoundingClientRect();
        const right = element.querySelector(".promise-tug-team--break")!.getBoundingClientRect();
        samples.push({
          // The SVG hand is at y=5 in its 14-unit viewBox, not at the
          // transparent bottom of the arm's rectangular element.
          handDistance: Math.max(...arms.map(arm => Math.abs(bar.top - (arm.top + arm.height * 5 / 14)))),
          headsFit: heads.every(head => head.left >= bar.left && head.right <= bar.right),
          crewGap: right.left - left.right,
          minorityWidth: Math.min(...widths),
        });
      }
      return samples;
    });
    for (const sample of measurements) {
      expect(sample.handDistance, `${split}% hands must grip the rail's upper edge`).toBeLessThan(2.5);
      expect(sample.headsFit, `${split}% avatars must stay in the card`).toBe(true);
      expect(sample.crewGap, `${split}% teams must have room between them`).toBeGreaterThan(15);
      expect(sample.minorityWidth, `${split}% minority rail must retain breathing room`).toBeGreaterThanOrEqual(.15);
    }
    await card.screenshot({ path: info.outputPath(`tug-${split}.png`) });
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(`[data-text-card-id="${promises[4].id}"] .promise-tug-stage`)).toHaveCSS("animation-name", "none");
});

test("media preview hands also grip the voting bar", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("mobile-"), "Mobile media tug geometry.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/play-card-previews");
  const stages = page.locator(".promise-tug-stage");
  await expect(stages).toHaveCount(6);
  for (const stage of await stages.all()) {
    await stage.scrollIntoViewIfNeeded();
    const distance = await stage.evaluate(element => {
      const top = element.querySelector(".promise-tug-rope")!.getBoundingClientRect().top;
      return Math.max(...Array.from(element.querySelectorAll(".chat-presence-arm"), node => {
        const arm = node.getBoundingClientRect();
        return Math.abs(top - (arm.top + arm.height * 5 / 14));
      }));
    });
    expect(distance).toBeLessThan(2.5);
  }
});
