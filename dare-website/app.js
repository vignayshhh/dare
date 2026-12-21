import { stickman, presenceRail } from './stickmen.js';
import { textCard, jailScene, startJailActivities, cardTypes, circleWall, circleHomeCast } from './product-previews.js';
import { icons } from './assets/icons.js';
import { eventStage, eventChapters } from './assets/event-preview.js';
import { createFeedMilestone } from './assets/feed-milestone.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const heroVideo = document.querySelector('#hero-video');
if (heroVideo && reduceMotion.matches) {
  heroVideo.autoplay = false;
  heroVideo.removeAttribute('autoplay');
}
const sceneVisibility = new Map();
function syncGroupMotion(group) {
  const visible = 'IntersectionObserver' in window ? Boolean(sceneVisibility.get(group)) : true;
  const animated = String(visible && !document.hidden && !reduceMotion.matches);
  if (group.matches('[data-animated]')) group.dataset.animated = animated;
  group.querySelectorAll('[data-animated]').forEach(character => {
    // PromiseTugFigures drives these bodies from one shared pull clock.
    // Its inner StickmanBody stays animate=false, exactly as in the app.
    character.dataset.animated = character.matches('.dws-tug-figures .dws-chat-stickman-motion') ? 'false' : animated;
  });
}
const people = [
  {label:'Maya',avatar:'./assets/maya-feed.webp',color:'#ef9690'},
  {label:'Kabir',avatar:'./assets/rohan.webp',color:'#d6d9da'},
  {label:'Priya',avatar:'./assets/priya-feed.webp',color:'#e8b2ae'},
  {label:'Arjun',avatar:'./assets/arjun.webp',color:'#d7c6b4'},
  {label:'Mira',avatar:'./assets/mira.webp',color:'#c9bfce'},
];

// All sample state stays in memory. No account, analytics or social API calls.
$$('[data-icon]').forEach(node => { node.innerHTML = icons[node.dataset.icon] || ''; });
$$('[data-icons]').forEach(node => { node.innerHTML = node.dataset.icons.split(',').map(name => icons[name] || '').join(''); });
const closingActivities = ['music','coffee','available','sleeping','chilling'];
$('#closing-cast').innerHTML = people.map((person,index) => stickman({...person,status:closingActivities[index],activityProps:true})).join('');
// The feed author becomes the same avatar-headed dancer used by FeedScreen.
$('#hype-stickman').innerHTML = `<div class="like-milestone-puppet"><div class="like-milestone-head"><img src="${people[0].avatar}" alt="" width="46" height="46"></div><div class="like-milestone-body"><span class="like-milestone-arm-left"><span class="like-milestone-bone-left"></span></span><span class="like-milestone-arm-right"><span class="like-milestone-bone-right"></span></span><span class="like-milestone-leg-left"><span class="like-milestone-bone-left"></span></span><span class="like-milestone-leg-right"><span class="like-milestone-bone-right"></span></span><span class="like-milestone-torso"></span></div></div><span class="like-milestone-shadow"></span><span class="like-milestone-impact"></span>`;
$('#jail-preview').innerHTML = jailScene({avatar:people[1].avatar,name:'Kabir'});
startJailActivities($('#jail-preview .dws-jail-scene'));
$('#circle-wall-preview').innerHTML = circleWall();
$('#circle-home-cast').innerHTML = circleHomeCast();
$('#chat-presence').innerHTML = presenceRail([
  {label:'Maya',avatar:'./assets/maya-feed.webp',color:'#ef9690',status:'music'},
  {label:'Arjun',avatar:'./assets/arjun.webp',color:'#d7c6b4',status:'coffee'},
  {label:'Mira',avatar:'./assets/mira.webp',color:'#d6d9da',status:'available'},
  {label:'Kabir',avatar:'./assets/rohan.webp',color:'#c9bfce',status:'sleeping'},
]);

const descriptions = {
  prediction:'Kabir says five minutes. You know better. Make the prediction and let your friends pick a side.',
  truth:'Asleep or ignoring the calls? Ask your friend. They can answer or pass, then the group weighs in.',
  deal:'A game of carrom. Chai on the loser. Agree on the stakes, then let your friends follow the deal.',
  promise:'The Goa trip has lived in chat for months. Make booking those tickets a promise your friends can follow.',
  rumour:'Someone is planning a surprise. Put the theory to the group and see who believes it.',
  custom:'Beach or mountains? Put both options in front of your friends and settle the plan together.',
};
const sourceMessages = {
  prediction:['Kabir','I’ll be there in five.'],
  truth:['Kabir','Sorry, I fell asleep. Just saw your calls.'],
  deal:['Maya','Beat me at carrom. I’ll buy the chai.'],
  promise:['Maya','I’m actually booking the tickets tonight.'],
  rumour:['Priya','Why is everyone being suspiciously quiet?'],
  custom:['Mira','Goa or Manali? We need to pick one.'],
};
let currentType = 'prediction';
let currentVote = null;

function renderCard(type) {
  currentType = type;
  currentVote = null;
  const card = cardTypes[type];
  $('#card-demo').innerHTML = textCard({type,interactive:true,avatar:people[0].avatar});
  $('#card-demo').setAttribute('aria-labelledby',`tab-${type}`);
  $('#type-description').textContent = descriptions[type];
  $('#vote-feedback').textContent = 'Go on. Pick a side.';
  $('#reset-vote').hidden = true;
  $$('.type-tabs [role="tab"]').forEach(tab => {
    const selected = tab.dataset.type === type;
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex = selected ? 0 : -1;
    tab.style.setProperty('--type-accent',card.color);
  });
  const source = $('#source-message');
  if (source) {
    source.querySelector('strong').textContent = sourceMessages[type][0];
    source.querySelector('p').textContent = sourceMessages[type][1];
    source.querySelector('small').textContent = `↳ Turn it into ${type === 'custom' ? 'your own question' : `a ${type}`}`;
  }
  syncGroupMotion($('#card-demo'));
}

// Native tab patterns: roving focus, arrows, Home/End. Keyboard updates instant.
function wireTabs(selector, key, onSelect) {
  const tabs = $$(selector);
  tabs.forEach((tab,index) => {
    tab.addEventListener('click',() => onSelect(tab.dataset[key]));
    tab.addEventListener('keydown',event => {
      let next;
      if (['ArrowRight','ArrowDown'].includes(event.key)) next = (index + 1) % tabs.length;
      if (['ArrowLeft','ArrowUp'].includes(event.key)) next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      onSelect(tabs[next].dataset[key]);
      tabs[next].focus({preventScroll:true});
      tabs[next].scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'instant'});
    });
  });
}
wireTabs('.type-tabs [role="tab"]','type',renderCard);
renderCard('prediction');

$('#card-demo').addEventListener('click',event => {
  const button = event.target.closest('button[data-vote]');
  if (!button || currentVote) return;
  currentVote = button.dataset.vote;
  $('#card-demo .dws-product-card').dataset.vote = currentVote;
  $$('#card-demo button[data-vote]').forEach(choice => choice.setAttribute('aria-pressed',String(choice === button)));
  $('#vote-feedback').textContent = `You picked “${button.textContent.trim()}”. Example vote only.`;
  $('#reset-vote').hidden = false;
});
$('#reset-vote').addEventListener('click',() => {
  renderCard(currentType);
  $('#card-demo button[data-vote]').focus({preventScroll:true});
});

let likes = 0;
// Exact palette + five-tap blend from src/utils/feedLikeEffects.ts.
const MAX_FEED_LIKE_TAPS = 50_000;
const LIKE_DANCE_INTERVAL = 50;
const LIKE_COLOR_INTERVAL = 25;
const heartColors = ['#fb625b','#c7353c','#c084fc','#38bdf8','#4ade80','#facc15'];
function feedHeartColor(taps) {
  const count = Math.max(0,Math.floor(taps));
  const stage = Math.floor(count / LIKE_COLOR_INTERVAL);
  if (stage === 0) return heartColors[0];
  const from = heartColors[(stage-1) % heartColors.length];
  const to = heartColors[stage % heartColors.length];
  const progress = Math.min(1,((count % LIKE_COLOR_INTERVAL)+1)/5);
  const blend = progress * progress * (3-2*progress);
  return `#${[1,3,5].map(offset => {
    const a = parseInt(from.slice(offset,offset+2),16);
    const b = parseInt(to.slice(offset,offset+2),16);
    return Math.round(a+(b-a)*blend).toString(16).padStart(2,'0');
  }).join('')}`;
}
const milestonePreview = $('#hype-milestone');
const hypeMedia = $('#hype-media');
const feedMilestone = createFeedMilestone({
  layer: $('#hype-celebration-layer'),
  stickman: $('#hype-stickman'),
  shower: $('#hype-heart-shower'),
  media: hypeMedia,
  avatar: $('.hype-demo [data-feed-author-avatar]'),
  reducedMotion: reduceMotion,
});
function addLikes(nextLikes, preview = false, burstPoint = null) {
  if (likes >= MAX_FEED_LIKE_TAPS) return;
  likes = Math.min(nextLikes,MAX_FEED_LIKE_TAPS);
  const formattedLikes = likes.toLocaleString('en-US');
  const isMilestone = likes % LIKE_DANCE_INTERVAL === 0;
  $('#hype-count').textContent = formattedLikes;
  const heartColor = feedHeartColor(likes);
  $('#hype-button').style.color = heartColor;
  $('#hype-button').dataset.liked = 'true';
  $('#hype-button').setAttribute('aria-label',`Hype this example post. ${formattedLikes} of 50,000 likes`);
  $('#hype-instruction').textContent = likes === MAX_FEED_LIKE_TAPS ? '50,000 likes. Maximum hype reached.' : isMilestone ? `${preview ? 'Preview: ' : ''}${formattedLikes} likes. A celebration every 50.` : `${formattedLikes} ${likes === 1 ? 'like' : 'likes'}. Double-tap the photo or tap the heart.`;
  if (!reduceMotion.matches && !preview) {
    const particle = document.createElement('span');
    particle.className = 'heart-particle';
    particle.textContent = '♥';
    particle.style.setProperty('--x',`${20 + (likes * 17) % 60}%`);
    const rect = hypeMedia?.getBoundingClientRect();
    if (rect) {
      particle.style.left = `${burstPoint ? burstPoint.x : rect.width / 2}px`;
      particle.style.top = `${burstPoint ? burstPoint.y : rect.height / 2}px`;
      particle.style.bottom = 'auto';
    }
    particle.style.setProperty('--size',`${24 + Math.min(likes,40)}px`);
    particle.style.setProperty('--heart',heartColor);
    particle.addEventListener('animationend',() => particle.remove(),{once:true});
    const particles = $('.heart-particles');
    // Keep rapid tapping light, even when a visitor goes well beyond 50 likes.
    if (particles.children.length >= 32) particles.firstElementChild.remove();
    particles.append(particle);
  }
  // Match the actual Feed: a celebration at every 50-tap milestone.
  if (isMilestone) {
    feedMilestone.play(likes,heartColor);
  }
  $('#hype-button').disabled = likes === MAX_FEED_LIKE_TAPS;
  hypeMedia?.setAttribute('aria-disabled',String(likes === MAX_FEED_LIKE_TAPS));
  if (milestonePreview) milestonePreview.disabled = likes === MAX_FEED_LIKE_TAPS;
}
$('#hype-button').addEventListener('click',() => addLikes(likes + 1));
// FeedScreen uses strict physical tap pairs within 320ms. Single taps do not
// like a photo; scrolling/swiping must remain available on the media surface.
if (hypeMedia) {
  let pointerStart = null;
  let pendingTap = null;
  const nestedControl = target => {
    const control = target.closest?.('button,a,input,textarea,select,video,audio,[role="button"]');
    return control && control !== hypeMedia;
  };
  hypeMedia.addEventListener('pointerdown',event => {
    if (nestedControl(event.target)) { pointerStart = null; pendingTap = null; return; }
    if (!event.isPrimary || event.button !== 0) return;
    pointerStart = {id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  hypeMedia.addEventListener('pointerup',event => {
    const start = pointerStart;
    pointerStart = null;
    if (nestedControl(event.target)) { pendingTap = null; return; }
    if (!start || start.id !== event.pointerId || Math.hypot(event.clientX-start.x,event.clientY-start.y) >= 10) return;
    event.stopPropagation();
    if (pendingTap === null || event.timeStamp-pendingTap > 320) { pendingTap = event.timeStamp; return; }
    pendingTap = null;
    const rect = hypeMedia.getBoundingClientRect();
    addLikes(likes + 1,false,{x:event.clientX-rect.left,y:event.clientY-rect.top});
  });
  hypeMedia.addEventListener('pointercancel',() => { pointerStart = null; });
  hypeMedia.addEventListener('keydown',event => {
    if (event.target !== hypeMedia || !['Enter',' '].includes(event.key)) return;
    event.preventDefault();
    if (event.repeat) return;
    pendingTap = null;
    addLikes(likes + 1);
  });
  // Assistive technologies can activate role=button through a zero-detail click.
  // Physical clicks are ignored here so pointer pairs cannot be counted twice.
  hypeMedia.addEventListener('click',event => {
    if (event.detail !== 0 || nestedControl(event.target)) return;
    pendingTap = null;
    addLikes(likes + 1);
  });
}
// An explicitly labelled website shortcut; it never sends reactions to the app.
milestonePreview?.addEventListener('click',() => {
  const demo = $('.hype-demo');
  const bounds = demo.getBoundingClientRect();
  if (bounds.top < 0 || bounds.bottom > window.innerHeight) demo.scrollIntoView?.({block:'center',behavior:reduceMotion.matches ? 'instant' : 'smooth'});
  addLikes(Math.max(100,(Math.floor(likes / 100) + 1) * 100),true);
});

const chapters = eventChapters;
function selectChapter(key) {
  const chapter = chapters[key];
  const panel = $('#event-description');
  panel.querySelector('.event-phase-copy > span').textContent = chapter.eyebrow;
  panel.querySelector('.event-phase-copy h3').textContent = chapter.title;
  panel.querySelector('.event-phase-copy p').textContent = chapter.description;
  $('#event-stage').innerHTML = eventStage(key);
  panel.setAttribute('aria-labelledby',`event-${key}`);
  $$('.event-chapters button').forEach(tab => {
    const selected = tab.dataset.chapter === key;
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
}
wireTabs('.event-chapters [role="tab"]','chapter',selectChapter);
selectChapter('before');

const dialog = $('#app-dialog');
const menuToggle = $('.menu-toggle');
const mainNav = $('#main-nav');
function closeMenu() {
  menuToggle.setAttribute('aria-expanded','false');
  mainNav.classList.remove('is-open');
}
menuToggle.addEventListener('click',() => {
  const opening = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded',String(opening));
  mainNav.classList.toggle('is-open',opening);
});
mainNav.addEventListener('click',event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown',event => { if (event.key === 'Escape') closeMenu(); });
document.addEventListener('click',event => {
  if (!mainNav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
});
const wishlistDialog = $('#wishlist-dialog');
const wishlistStatus = $('#wishlist-status');
function updateWishlistStatus() {
  try { if (localStorage.getItem('dare-website-interest') === 'yes') {
    wishlistStatus.textContent = 'DARE is on your wishlist in this browser. Thanks for expressing your interest.';
    $('#wishlist-confirm').textContent = 'Added to wishlist';
    $('#wishlist-confirm').disabled = true;
  } } catch {}
}
updateWishlistStatus();
$$('[data-wishlist]').forEach(button => button.addEventListener('click',() => {
  updateWishlistStatus();
  wishlistDialog.showModal();
}));
$('#wishlist-confirm').addEventListener('click',() => {
  try { localStorage.setItem('dare-website-interest','yes'); } catch {}
  updateWishlistStatus();
  wishlistStatus.textContent = 'DARE is on your wishlist in this browser. Thanks for expressing your interest.';
  $('#wishlist-confirm').textContent = 'Added to wishlist';
  $('#wishlist-confirm').disabled = true;
});
$$('[data-open-app]').forEach(button => button.addEventListener('click',() => {
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else window.location.href = 'https://dare-web-app.vercel.app';
}));
dialog.addEventListener('click',event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});

if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('is-seen'); observer.unobserve(entry.target); }
  }),{threshold:.08});
  $$('.reveal').forEach(element => { element.classList.add('is-ready'); observer.observe(element); });
}
// Pause ambient character motion offscreen and whenever the tab is hidden.
const characterGroups = $$('.dare-story-rail, .closing-cast, .dws-presence-rail, .circle-home-cast, #card-demo, #jail-preview');
if ('IntersectionObserver' in window) {
  const updateMotion = () => characterGroups.forEach(syncGroupMotion);
  const characterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => sceneVisibility.set(entry.target,entry.isIntersecting));
    updateMotion();
  });
  characterGroups.forEach(group => characterObserver.observe(group));
  updateMotion();
  document.addEventListener('visibilitychange',updateMotion);
  reduceMotion.addEventListener('change',updateMotion);
}
