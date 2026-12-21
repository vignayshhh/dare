// DOM unit checks only. No browser, external requests, or authenticated app state.
// Uses the existing parent repository's jsdom installation; no runtime dependency.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const appUrl = new URL('./app.js', import.meta.url);
let assertions = 0;
function check(value, message) { assertions++; assert.ok(value, message); }

async function scenario({ reducedMotion = false, savedTheme = null, storageDenied = false, milestoneShortcut = true } = {}) {
  const dom = new JSDOM(html, { url: 'http://127.0.0.1:4173/', pretendToBeVisual: true });
  const { window } = dom;
  const { document } = window;
  // Keep this controller test independent of the concurrent markup refinement.
  const mediaSurface = document.getElementById('hype-media') || document.querySelector('.hype-image-wrap');
  mediaSurface.id = 'hype-media';
  mediaSurface.setAttribute('role','button');
  mediaSurface.tabIndex = 0;
  // Exercise the optional shortcut independently of the current page composition.
  if (milestoneShortcut && !document.getElementById('hype-milestone')) {
    const preview = document.createElement('button');
    preview.id = 'hype-milestone';
    preview.textContent = 'Preview the next 50-like celebration';
    document.body.append(preview);
  } else if (!milestoneShortcut) document.getElementById('hype-milestone')?.remove();
  const errors = [];
  const network = [];
  const timers = new Map();
  const intervals = new Map();
  const observers = [];
  let timerId = 0;
  window.setInterval = (callback, delay) => { const id = ++timerId; intervals.set(id, { callback, delay }); return id; };
  window.clearInterval = id => intervals.delete(id);
  let hidden = false;
  const mediaListeners = [];
  const media = { matches: reducedMotion, addEventListener: (_event, listener) => mediaListeners.push(listener) };
  window.matchMedia = () => media;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
  window.addEventListener('error', event => errors.push(event.error || event.message));
  const failNetwork = kind => (...args) => { network.push(kind); throw new Error(`Unexpected ${kind} request: ${String(args[0])}`); };
  window.fetch = failNetwork('fetch');
  window.XMLHttpRequest = class { constructor() { failNetwork('XHR')(); } };
  window.WebSocket = class { constructor() { failNetwork('WebSocket')(); } };
  window.navigator.sendBeacon = failNetwork('beacon');
  class Observer {
    constructor(callback) { this.callback = callback; this.targets = new Set(); observers.push(this); }
    observe(target) { this.targets.add(target); }
    unobserve(target) { this.targets.delete(target); }
    disconnect() { this.targets.clear(); }
    emit(isIntersecting) { this.callback([...this.targets].map(target => ({ target, isIntersecting }))); }
  }
  window.IntersectionObserver = Observer;
  // jsdom has no native modal behavior. The stubs only test the app's calls;
  // platform focus trapping, Escape and method=dialog require browser QA.
  let opened = 0;
  let closed = 0;
  window.HTMLDialogElement.prototype.showModal = function () { opened++; this.open = true; };
  window.HTMLDialogElement.prototype.close = function () { closed++; this.open = false; };
  if (savedTheme) window.localStorage.setItem('dare-website-theme', savedTheme);
  const localStorage = storageDenied ? { getItem() { throw new Error('Storage unavailable'); }, setItem() { throw new Error('Storage unavailable'); } } : window.localStorage;
  const globals = { window, document, localStorage, IntersectionObserver: Observer, fetch: failNetwork('global fetch'), setTimeout: callback => { const id = ++timerId; timers.set(id, callback); return id; }, clearTimeout: id => timers.delete(id) };
  const previous = new Map(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  try {
    await import(`${appUrl.href}?test=${reducedMotion}-${savedTheme}-${storageDenied}-${milestoneShortcut}`);
    const $ = selector => document.querySelector(selector);
    const $$ = selector => [...document.querySelectorAll(selector)];
    const key = (element, value) => element.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }));
    const selected = selector => $$(selector).filter(tab => tab.getAttribute('aria-selected') === 'true');

    check($('#hero-video source')?.getAttribute('src') === './assets/friends-hero.mp4' && $('#jail-preview').children.length > 0, 'Hero video and source-derived previews render');
    check($('#source-message strong').textContent === 'Kabir', 'Prediction uses the current friend example');
    check(new Set($$('#closing-cast [data-status]').map(figure => figure.dataset.status)).size >= 4, 'Closing cast uses varied app activities rather than one synchronised dance');
    check($$('.type-tabs [role=tab]').length === 6, 'All six card types are exposed');
    for (const tab of $$('.type-tabs [role=tab]')) {
      tab.click();
      check(selected('.type-tabs [role=tab]').length === 1 && tab.tabIndex === 0, 'Exactly one selected, tabbable card type');
      check($('#card-demo').getAttribute('aria-labelledby') === tab.id, 'Card panel points to selected tab');
      const choices = $$('#card-demo button[data-vote]');
      check(choices.length === 2, 'Each card supplies exactly two choices');
      choices[0].click();
      check(choices[0].getAttribute('aria-pressed') === 'true' && !$('#reset-vote').hidden, 'Vote selected and reset exposed');
      check($('#card-demo .dws-product-card').dataset.vote === 'positive', 'Vote drives the positive tug illustration');
      choices[1].click();
      check(choices[0].getAttribute('aria-pressed') === 'true' && choices[1].getAttribute('aria-pressed') === 'false', 'A second click cannot silently overwrite a committed demo vote');
      $('#reset-vote').click();
      check($$('#card-demo [aria-pressed=true]').length === 0 && $('#reset-vote').hidden, 'Reset clears choice and restores reset state');
      check(!$('#card-demo .dws-product-card').hasAttribute('data-vote'), 'Reset also clears the tug bias');
      check(document.activeElement === $('#card-demo button[data-vote]'), 'Reset restores focus to first vote');
      $$('#card-demo button[data-vote]')[1].click();
      check($('#card-demo .dws-product-card').dataset.vote === 'negative', 'Negative vote drives the other tug direction');
      check($('#vote-feedback').textContent.includes('Example vote only'), 'Feedback labels local illustrative vote');
    }
    const first = $('#tab-prediction');
    first.click(); first.focus(); key(first, 'ArrowLeft');
    check(document.activeElement.id === 'tab-custom', 'Card tab backward navigation wraps');
    key(document.activeElement, 'Home');
    check(document.activeElement === first, 'Home selects first card');
    key(first, 'ArrowDown');
    check(document.activeElement.id === 'tab-truth', 'Vertical ArrowDown selects next card');
    key(document.activeElement, 'End');
    check(document.activeElement.id === 'tab-custom', 'End selects last card');
    key(document.activeElement, 'ArrowRight');
    check(document.activeElement === first && $('#reset-vote').hidden, 'Forward wrap returns to clean first card');

    check($('#event-stage .event-visual--before'), 'Event preview starts with the actual before composition');
    for (const tab of $$('.event-chapters [role=tab]')) {
      tab.click();
      check(selected('.event-chapters [role=tab]').length === 1 && tab.tabIndex === 0, 'One event stage selected');
      check($('#event-description').getAttribute('aria-labelledby') === tab.id && $('#event-description p').textContent.length > 30, 'Event stage updates content and accessible label');
      check($(`#event-stage .event-visual--${tab.dataset.chapter}`) && $$('#event-stage .event-visual').length === 1, 'Event changes its visual scene as well as its text');
      check($('#event-stage').textContent.includes('Kabir will be late.'), 'The same prediction carries through all Event stages');
      if (tab.dataset.chapter === 'after') check($('#event-stage').textContent.includes('18 minutes late') && $('#event-stage').textContent.includes('Maya sang it.'), 'Event recap resolves the prediction and retains Dare proof');
    }
    key($('#event-after'), 'ArrowRight');
    check(document.activeElement.id === 'event-before', 'Event tabs wrap with keyboard');

    check(!$('.theme-toggle') && document.documentElement.dataset.theme === 'dark', 'Header has a consistent dark theme');

    const dialog = $('#app-dialog');
    dialog.getBoundingClientRect = () => ({ left: 50, top: 50, right: 450, bottom: 450 });
    for (const button of $$('[data-open-app]')) {
      button.click();
      check(dialog.open, 'Every app CTA opens disclosure dialog');
      dialog.dispatchEvent(new window.MouseEvent('click', { bubbles: true, clientX: 100, clientY: 100 }));
      check(dialog.open, 'Click inside modal does not dismiss');
      dialog.dispatchEvent(new window.MouseEvent('click', { bubbles: true, clientX: 10, clientY: 10 }));
      check(!dialog.open, 'Backdrop click dismisses modal');
    }
    check(opened === closed, 'Each modal open has a matching close');
    check($('#app-dialog a').href === 'https://dare-web-app.vercel.app/' && $('#app-dialog a').rel.includes('noopener'), 'Public app link is explicit and isolated');

    const button = $('#hype-button');
    for (let i = 0; i < 24; i++) button.click();
    check(button.style.color === 'rgb(251, 98, 91)', 'Initial heart shade lasts through 24 taps');
    button.click();
    check(button.style.color !== 'rgb(251, 98, 91)', '25th tap begins the next colour stage');
    for (let i = 25; i < 29; i++) button.click();
    check(button.style.color === 'rgb(199, 53, 60)', 'Five-tap blend reaches the current app deep red');
    for (let i = 29; i < 49; i++) button.click();
    check($('#hype-count').textContent === '49' && !button.disabled, 'Multilike remains usable through 49');
    check(!$('#hype-stickman').classList.contains('is-visible'), 'No early 50-tap milestone');
    button.click();
    check($('#hype-count').textContent === '50' && !button.disabled, '50 likes is a milestone, not the cap');
    check($('#hype-stickman').classList.contains('is-visible'), '50-tap author celebration appears');
    check($('#hype-stickman').dataset.dance === 'groove', 'First milestone selects the feed groove');
    check($('.heart-particles').children.length === (reducedMotion ? 0 : 32), 'Reduced motion suppresses particles and rapid tapping bounds their count');
    $$('.heart-particle').forEach(particle => particle.dispatchEvent(new window.Event('animationend')));
    check($('.heart-particles').children.length === 0, 'Completed particles are removed');
    for (const callback of [...timers.values()]) callback();
    check(!$('#hype-stickman').classList.contains('is-visible'), 'Celebration clears after its timer');
    button.click();
    check($('#hype-count').textContent === '51', 'Normal tapping continues past the old 50-tap cap');
    if (milestoneShortcut) {
      $('#hype-milestone').click();
      check($('#hype-count').textContent === '100' && !button.disabled, 'Shortcut advances only to the next 50-like milestone');
      check($('#hype-instruction').textContent.startsWith('Preview: '), 'Shortcut feedback explicitly labels sample preview');
    } else {
      for (let i = 51; i < 100; i++) button.click();
      check($('#hype-count').textContent === '100', 'Core Multilike works when optional shortcut is absent');
    }
    check($('#hype-stickman').classList.contains('is-visible') && $('#hype-stickman').dataset.dance === 'shuffle', 'Second milestone celebrates again with the alternate feed dance');
    const mediaTarget = $('#hype-media');
    mediaTarget.getBoundingClientRect = () => ({left:20,top:10,width:200,height:300});
    const mediaPhoto = mediaTarget.querySelector('img');
    const count = () => Number($('#hype-count').textContent.replaceAll(',',''));
    const pointer = (type,time,{target=mediaPhoto,x=80,y=60,id=1,isPrimary=true,button=0}={}) => {
      const event = new window.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button});
      Object.defineProperties(event,{timeStamp:{value:time},pointerId:{value:id},isPrimary:{value:isPrimary}});
      target.dispatchEvent(event);
    };
    const tap = time => { pointer('pointerdown',time-1); pointer('pointerup',time); };
    tap(100);
    check(count() === 100, 'Single media tap does not like the post');
    tap(200);
    check(count() === 101, 'A physical double-tap adds one like');
    if (!reducedMotion) check($('.heart-particles').lastElementChild.style.left === '60px' && $('.heart-particles').lastElementChild.style.top === '50px', 'Double-tap heart burst starts at the tapped media position');
    tap(250);
    check(count() === 101, 'Third tap begins a fresh strict pair');
    tap(300);
    check(count() === 102, 'Four physical taps yield exactly two likes');
    mediaPhoto.dispatchEvent(new window.MouseEvent('click',{bubbles:true,detail:1}));
    mediaPhoto.dispatchEvent(new window.MouseEvent('click',{bubbles:true,detail:2}));
    mediaPhoto.dispatchEvent(new window.MouseEvent('dblclick',{bubbles:true,detail:2}));
    check(count() === 102, 'Compatibility click and dblclick events never duplicate pointer likes');
    tap(1000); tap(1350);
    check(count() === 102, 'Tap pair more than 320ms apart does not count');
    tap(1450);
    check(count() === 103, 'Expired pair can begin a new valid double-tap');
    tap(2000);
    pointer('pointerdown',2090); pointer('pointerup',2100,{x:90});
    check(count() === 103, 'A 10px swipe does not create a like');
    tap(2400); tap(2500);
    check(count() === 104, 'Tapping still works after a swipe');
    pointer('pointerdown',2590); pointer('pointercancel',2595); pointer('pointerup',2600);
    pointer('pointerdown',2690,{isPrimary:false}); pointer('pointerup',2700,{isPrimary:false});
    pointer('pointerdown',2790,{button:2}); pointer('pointerup',2800,{button:2});
    pointer('pointerdown',2890,{id:2}); pointer('pointerup',2900,{id:3});
    check(count() === 104, 'Cancelled, secondary, right-click and mismatched pointer gestures do not like');
    key(mediaTarget,'Enter'); key(mediaTarget,' ');
    mediaTarget.dispatchEvent(new window.KeyboardEvent('keydown',{key:' ',repeat:true,bubbles:true,cancelable:true}));
    check(count() === 106, 'Keyboard activation adds one per press and suppresses held-key repeats');
    const nestedButton = document.createElement('button');
    mediaTarget.append(nestedButton);
    pointer('pointerdown',2990,{target:nestedButton}); pointer('pointerup',3000,{target:nestedButton});
    nestedButton.click();
    check(count() === 106, 'Nested media controls cannot accidentally like a post');
    nestedButton.remove();
    mediaTarget.click();
    check(count() === 107, 'Assistive zero-detail activation adds one like');
    if (reducedMotion && milestoneShortcut) {
      while (count() < 49_900) $('#hype-milestone').click();
      for (let i = count(); i < 49_999; i++) button.click();
      check($('#hype-count').textContent === '49,999' && !button.disabled, 'Ordinary taps remain enabled just below the current cap');
      button.click();
      check($('#hype-count').textContent === '50,000' && button.disabled && $('#hype-milestone').disabled, 'Both controls stop at the current 50,000 cap');
      button.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      $('#hype-milestone').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      check($('#hype-count').textContent === '50,000', 'Synthetic events cannot exceed the cap');
      check(button.getAttribute('aria-label').includes('50,000 of 50,000'), 'Accessible count reports the current cap');
      tap(4000); tap(4100); key(mediaTarget,'Enter');
      check(count() === 50_000 && mediaTarget.getAttribute('aria-disabled') === 'true', 'Media and keyboard respect the same 50,000 cap');
      check($('.heart-particles').children.length === 0, 'Reduced motion remains particle-free through the cap');
    }

    observers.forEach(observer => observer.emit(true));
    const jailScene = $('#jail-preview .dws-jail-scene');
    const [jailClock] = intervals.values();
    check(intervals.size === 1 && jailClock.delay >= 9000 && jailClock.delay < 13000, 'Jail uses the current app activity interval');
    const originalActivity = jailScene.dataset.activity;
    jailClock.callback();
    check(reducedMotion ? jailScene.dataset.activity === originalActivity : jailScene.dataset.activity !== originalActivity, 'Jail changes to a different idle activity only when motion is enabled');
    const characters = $$('.dare-story-rail [data-animated], .closing-cast [data-animated]');
    check(characters.every(character => character.dataset.animated === String(!reducedMotion)), 'Character motion follows visibility and reduced-motion preference');
    check($('#card-demo .dws-product-card').dataset.animated === String(!reducedMotion) && $('#jail-preview .dws-jail-scene').dataset.animated === String(!reducedMotion), 'Card and jail scenes follow their stable parent visibility');
    $('#tab-truth').click();
    check($('#card-demo .dws-product-card').dataset.animated === String(!reducedMotion), 'Replacing a card preserves current motion visibility');
    $('#jail-preview').dataset.animated = 'true';
    hidden = true;
    document.dispatchEvent(new window.Event('visibilitychange'));
    const hiddenActivity = jailScene.dataset.activity;
    jailClock.callback();
    check(jailScene.dataset.activity === hiddenActivity, 'Hidden jail scene does not advance its activity');
    check(characters.every(character => character.dataset.animated === 'false'), 'Hidden document pauses character motion');
    check($('#jail-preview').dataset.animated === 'false' && $('#jail-preview .dws-jail-scene').dataset.animated === 'false', 'Motion update covers the animated group itself and its descendants');
    $('#tab-promise').click();
    check($('#card-demo .dws-product-card').dataset.animated === 'false', 'New card stays paused while document hidden');
    hidden = false; media.matches = true; mediaListeners.forEach(listener => listener());
    check(characters.every(character => character.dataset.animated === 'false'), 'Live reduced-motion preference pauses characters');
    check(network.length === 0, 'Demonstrations issue no fetch/XHR/WebSocket/beacon requests');
    check(errors.length === 0, `No DOM event errors: ${errors.join('; ')}`);
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
    window.close();
  }
}

await scenario();
await scenario({ reducedMotion: true, savedTheme: 'light' });
await scenario({ savedTheme: 'invalid', storageDenied: true, milestoneShortcut: false });
console.log(`DOM interaction checks passed: ${assertions} assertions across normal, reduced-motion and denied-storage states. No browser/layout/native-dialog certification.`);
