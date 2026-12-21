/* Authenticated UI smoke test. Fixtures are response interceptions in this tab
   only: no demo rows are written to the database and all routes are removed. */
const { chromium } = require("playwright");
const fs = require("fs");
const ts = require("typescript");
const assert = require("node:assert/strict");
const out = ".tmp/events-design-qa";
fs.mkdirSync(out, { recursive: true });
const mod = { exports: {} };
new Function("exports", "module", ts.transpileModule(fs.readFileSync("src/lib/eventMocks.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(mod.exports, mod);
const fixtures = mod.exports;
const resetScroll = async p => {
  await p.waitForTimeout(500);
  await p.evaluate(() => { document.querySelectorAll("*").forEach(el => { if (el.scrollTop) el.scrollTop = 0; }); });
  await p.waitForTimeout(300);
};
(async () => {
  const browser = await chromium.connectOverCDP("http://127.0.0.1:9222");
  const page = await browser.contexts()[0].newPage();
  await page.setViewportSize({ width: Number(process.env.EVENT_QA_WIDTH || 390), height: 844 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto("http://localhost:3000/");
    await page.getByRole("button", { name: "Circle", exact: true }).click();
    await page.getByRole("button", { name: "See all Events" }).waitFor();
    await resetScroll(page);
    await page.screenshot({ path: `${out}/01-authenticated-circle.png` });
    await page.getByRole("button", { name: "See all Events" }).click();
    await page.getByRole("heading", { name: "Events", exact: true, level: 1 }).waitFor();
    await resetScroll(page);
    await page.screenshot({ path: `${out}/02-authenticated-events.png` });
    await page.getByRole("button", { name: "Create Event", exact: true }).first().click();
    await page.getByLabel("Event name", { exact: true }).fill("Design check");
    await page.getByLabel("Start date", { exact: true }).fill("2026-10-24");
    await page.getByLabel("Start time", { exact: true }).fill("19:00");
    await resetScroll(page);
    await page.screenshot({ path: `${out}/03-authenticated-create.png` });
    await page.getByRole("button", { name: "Review Event", exact: true }).click();
    await resetScroll(page);
    await page.screenshot({ path: `${out}/04-authenticated-review.png` });
    await page.getByRole("button", { name: "Back to event details" }).click();
    await page.getByRole("button", { name: "Back to Events", exact: true }).click();
    // Reuse the actual authenticated navigation and override only Events reads.
    await page.route("**/api/events**", async route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== "GET") return route.continue();
      const id = url.pathname.split("/")[3];
      if (!id) return route.fulfill({ json: { success: true, data: { events: fixtures.mockEvents } } });
      const event = fixtures.mockEvent(id);
      if (!event) return route.continue();
      const sourceActivities = fixtures.mockActivitiesFor(id);
      if (id === "mock-complete") sourceActivities.push(...fixtures.mockActivitiesFor("mock-upcoming").map(a => ({ ...a, id: `recap-${a.id}`, eventId: id })), ...fixtures.mockActivitiesFor("mock-live").map(a => ({ ...a, id: `recap-${a.id}`, eventId: id })));
      const activities = sourceActivities.map(a => ({
        ...a, metadata: { ...a.metadata, ...(a.activityKind === "dare" ? { mediaUrl: "/images/events/rooftop.jpg", mediaType: "image" } : {}) },
      }));
      return route.fulfill({ json: { success: true, data: { event, activities, attendance: fixtures.mockAttendance, history: [] } } });
    });
    // Navigate back to Circle then Events so the list is fetched again.
    await page.locator(".event-back").click();
    await page.getByRole("button", { name: "See all Events" }).click();
    await page.getByRole("heading", { name: "Rooftop birthday chaos", exact: true }).waitFor();
    await resetScroll(page);
    await page.screenshot({ path: `${out}/05-authenticated-fixture-list.png` });
    const heights = await page.locator(".event-discovery-card > img").evaluateAll(es => es.map(e => e.getBoundingClientRect().height));
    assert(heights.every(h => Math.abs(h - heights[0]) < 1), "Event media cards must have equal dimensions");
    await page.getByRole("button", { name: /Rooftop birthday chaos/ }).click();
    await page.getByRole("heading", { name: "Getting ready", exact: false }).waitFor();
    await resetScroll(page);
    await page.screenshot({ path: `${out}/06-authenticated-fixture-before.png` });
    assert.equal(await page.locator(".chapter-readiness").count(), 1);
    assert.equal(await page.getByRole("button", { name: "Wrap up Event", exact: true }).count(), 0);
    assert.equal(await page.locator('.chapter-rsvp-label').count(), 0, 'RSVP must stay in the options menu');
    const palette = await page.locator('.event-detail-screen').evaluate(el => ({ background: getComputedStyle(el).backgroundColor, heading: getComputedStyle(el.querySelector('h1')).color, button: getComputedStyle(el.querySelector('.event-add-story')).backgroundImage }));
    assert.deepEqual(palette, { background: 'rgb(8, 9, 10)', heading: 'rgb(225, 239, 215)', button: 'linear-gradient(rgb(239, 177, 191), rgb(223, 160, 175))' });
    await page.getByRole('button', { name: 'Event options', exact: true }).click();
    const options = page.getByRole('dialog', { name: 'Event options', exact: true });
    await options.waitFor();
    assert.equal(await options.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(8, 9, 10)', 'Options use the cinematic black surface');
    assert.equal(await options.locator('.chapter-management').count(), 3, 'Attendance, RSVP and history belong in options');
    await options.getByText('Your RSVP', { exact: true }).click();
    await options.getByLabel('Your RSVP', { exact: true }).waitFor({ state: 'visible' });
    await page.getByRole('button', { name: 'Close Event options' }).click();
    assert.equal(await page.getByRole("button", { name: "Going", exact: true }).count(), 0);
    const order = await page.locator(".chapter-section-heading").allTextContents();
    assert(order[0].includes("Getting ready"), "Preparation must appear before predictions");
    await page.getByRole("button", { name: "Start the fun", exact: true }).click();
    await page.getByRole("dialog", { name: "Add to the Event story" }).waitFor();
    assert.equal(await page.getByRole('dialog', { name: 'Add to the Event story' }).evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(8, 9, 10)', 'Action sheet uses the cinematic black surface');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/07-authenticated-fixture-actions.png` });
    const sheet = await page.getByRole("dialog", { name: "Add to the Event story" }).boundingBox();
    assert(sheet.y >= 0 && sheet.y + sheet.height <= 845, "Action sheet must fit viewport");
    await page.getByRole("button", { name: "Close actions" }).click();
    await page.locator(".event-detail-nav > button").first().click();
    await page.getByRole("button", { name: /Midnight snack run/ }).click();
    await page.getByRole("button", { name: "during", exact: true }).waitFor();
    await resetScroll(page);
    await page.locator('.event-detail-cover').waitFor({ state: 'visible' });
    assert.equal(await page.locator('.chapter-readiness').count(), 0, 'During must not show readiness controls');
    assert.equal(await page.getByRole('button', { name: 'Wrap up Event', exact: true }).count(), 0);
    await page.getByRole('button', { name: 'Keep the party going', exact: true }).waitFor();
    const cover = await page.locator('.event-detail-cover').boundingBox();
    const coverOptions = await page.locator('.event-cover-options').boundingBox();
    assert(cover.height >= 279.5 && coverOptions.x > cover.x + cover.width / 2 && coverOptions.y < cover.y + 65, `Cover stays cinematic with options in its top-right corner: ${JSON.stringify({cover, coverOptions})}`);
    await resetScroll(page);
    await page.screenshot({ path: `${out}/08-authenticated-fixture-during.png` });
    await page.locator(".event-detail-nav > button").first().click();
    await page.getByRole("button", { name: /The night we kept/ }).click();
    await page.locator("#event-after-results").waitFor();
    await resetScroll(page);
    await page.screenshot({ path: `${out}/09-authenticated-fixture-after.png` });
    const relive = page.getByRole("button", { name: /Relive the night/ });
    await relive.click();
    await page.getByRole("dialog").waitFor();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/10-authenticated-fixture-recap.png` });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, "No horizontal overflow");
    assert.deepEqual(errors, [], "No browser runtime errors");
    console.log("PASS: authenticated navigation, create/review, equal cards, Before ordering, action sheet viewport, During, After, recap, no overflow/runtime errors.");
  } finally {
    await page.unrouteAll({ behavior: "wait" });
    await page.close();
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

