/** Source-derived excerpts of actual DARE components, with fictional sample data.
 * TextCardHeading.tsx, TextCardDeclaration, PredictionFeedScreen.tsx,
 * MainScreen.tsx/SwipeableTruthCard, PromiseTugFigures.tsx/promise-tug.css,
 * CircleJailScreen.tsx and CourtStickman.tsx. No generated imagery.
 * Demo interactions belong to the website controller; no social actions are sent.
 */
import { stickman } from './stickmen.js';
const esc = (value = '') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const avatarMarkup = (avatar, name) => avatar && /^(https?:\/\/|\.?\.?\/|[a-zA-Z0-9_-]+\/)/.test(avatar)
  ? `<img src="${esc(avatar)}" alt="" loading="lazy" decoding="async">` : esc(name.charAt(0));

export const cardTypes = {
  prediction: {category:'Prediction',action:'made a',color:'#f7f7f4',secondary:'#ef9690',statement:'Kabir will be late. Again.',choices:['Happens',"Won’t happen"]},
  truth: {category:'Truth',action:'asked a',color:'#f7f7f4',secondary:'#ef9690',statement:'Did you really fall asleep, or just ignore our calls?',answer:'Kabir answered: “I was watching the match.”',choices:['Truth','Lie']},
  promise: {category:'Promise',action:'made a',color:'#f7f7f4',secondary:'#ef9690',statement:'I will finally book our Goa tickets tonight.',choices:['Will keep','Will break']},
  deal: {category:'Deal',action:'made a',color:'#f7f7f4',secondary:'#ef9690',statement:'Beat me at carrom. I’ll buy the chai.',stakes:['If Arjun wins, Maya buys the chai.','If Maya wins, Arjun buys it.'],choices:['Will happen',"Won’t happen"]},
  rumour: {category:'Rumour',action:'heard a',color:'#f7f7f4',secondary:'#ef9690',statement:'Someone is planning a surprise rooftop party.',choices:['Believe it','Call cap']},
  custom: {category:'Custom',action:'created a',color:'#f7f7f4',secondary:'#ef9690',statement:'Settle this. Beach or mountains?',choices:['Beach','Mountains']},
};

function declaration(text) {
  const phrase = text.match(/^([\s\S]*?)(\S+(?:\s+\S+){0,2}\s*)$/);
  return phrase ? `${esc(phrase[1])}<span>${esc(phrase[2])}</span>` : esc(text);
}

export function textCard({type = 'prediction', interactive = false, avatar = '', author = 'Maya'} = {}) {
  const key = Object.hasOwn(cardTypes,type) ? type : 'prediction';
  const card = cardTypes[key];
  const tag = interactive ? 'button' : 'span';
  const attrs = interactive ? 'type="button" aria-pressed="false"' : '';
  return `<article class="dws-product-card dws-product-card--${key}" data-card-type="${key}" data-preview="true" data-animated="true" style="--card-accent:${card.color};--card-opponent:${card.secondary}">
    <header class="dws-card-heading"><div class="dws-card-avatar">${avatarMarkup(avatar,author)}</div><div class="dws-card-byline"><div><strong>${esc(author)}</strong><time>2h 14m</time></div><p>${card.action} <b>${card.category}</b></p></div></header>
    <section class="dws-card-declaration${key==='truth'?' is-compact':''}"><span class="dws-card-quote" aria-hidden="true">“</span><p>${declaration(card.statement)}</p>${card.answer?`<div class="dws-card-answer">${esc(card.answer)}</div>`:''}${card.stakes?`<div class="dws-card-stakes"><b>The stakes</b>${card.stakes.map(s=>`<p>${esc(s)}</p>`).join('')}</div>`:''}</section>
    <div class="dws-card-stats"><p>Your group. Two sides.</p><div class="dws-tug-stage" aria-hidden="true"><div class="dws-tug-figures" data-animated="true" data-active="true"><div class="dws-tug-team dws-tug-team--keep">${tugPerson('arjun',card.color,0,true)}${tugPerson('rohan',card.color,1)}${tugPerson('maya-feed',card.color,2,false,'positive')}</div><div class="dws-tug-team dws-tug-team--break">${tugPerson('mira',card.secondary,0,true)}${tugPerson('tara',card.secondary,1)}${tugPerson('maya-feed',card.secondary,2,false,'negative')}</div></div><div class="dws-tug-rope"><div></div><div></div></div></div><div class="dws-card-vote-labels"><span>${card.choices[0]}</span><span>${card.choices[1]}</span></div></div>
    <div class="dws-card-votes">${card.choices.map((choice,index)=>`<${tag} ${attrs} class="dws-card-vote" data-vote="${index?'negative':'positive'}">${esc(choice)}</${tag}>`).join('')}</div><p class="dws-card-preview-note">Sample card</p>
  </article>`;
}

/** The current PromiseTugFigures rig: original compact figure, then voters.
 * StickmanBody's exact head/body geometry is reused; promise-tug.css hides
 * legs, bends both elbows and mirrors only the opposing body. */
function tugPerson(avatar, color, index = 0, base = false, vote = '') {
  const figure = stickman({label:'',avatar:`./assets/${avatar}.webp`,color,compact:base,animate:false,status:'available'})
    .replace(/^<span class="dare-stickman">/, '').replace(/<\/span>$/, '');
  return `<div class="dws-tug-person dws-tug-person--${base ? 'base' : 'voter'}${vote ? ' dws-tug-person--viewer' : ''}"${vote ? ` data-tug-vote="${vote}"` : ''} style="--member-index:${index}"><div class="dws-tug-scale">${figure}</div></div>`;
}

/** CourtStickman.tsx geometry with CircleJailScreen's complete idle activity rig.
 * Avatar's size={78} resolves to 73px; the current screen scales the court by 1.25.
 * This sample person uses a normal avatar, not the preview-only Vignesh crop. */
export function jailScene({avatar = '', name = 'Kabir'} = {}) {
  return `<div class="dws-jail-scene" data-animated="true" data-activity="pace" role="img" aria-label="Example DARE Jail cell with ${esc(name)}'s avatar-headed stickman, sentenced for saying on my way while still at home"><div class="dws-jail-window"><span class="dws-jail-moon"></span><div>${'<i></i>'.repeat(3)}</div></div><div class="dws-jail-light"><i></i><span></span></div><div class="dws-jail-note">Said “on my way”.<br>Still at home.<small>Love, the Circle</small></div><div class="dws-jail-prisoner"><div class="dws-jail-activity"><div class="dws-court-character"><span class="dws-court-mood" data-jail-mood aria-hidden="true">😔</span><div class="dws-court-inner"><div class="dws-court-head"><div class="dws-court-avatar">${avatarMarkup(avatar,name)}</div></div><div class="dws-court-body"><i class="spine"></i><i class="arm left"></i><i class="arm right"></i><i class="leg left"></i><i class="leg right"></i></div></div></div><span class="dws-court-name">${esc(name)}</span><span class="dws-jail-prop-book" aria-hidden="true">📖</span><span class="dws-jail-prop-zzz" aria-hidden="true">💤</span></div><span class="dws-jail-prisoner-shadow"></span></div><div class="dws-jail-bars">${'<i></i>'.repeat(7)}<span></span></div><div class="dws-jail-bench"></div></div>`;
}

/** Same random, nonrepeating activity selection and interval as CircleJailScreen.
 * Only visible, motion-enabled website previews advance their local idle state. */
export function startJailActivities(scene) {
  if (!scene) return () => {};
  const document = scene.ownerDocument;
  const view = document.defaultView;
  const activities = ['pace','read','sit','sleep','pushup'];
  const moods = {pace:'😔',read:'🤓',sit:'🥱',sleep:'😴',pushup:'😤'};
  const timer = view.setInterval(() => {
    if (scene.dataset.animated !== 'true' || document.hidden || view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const previous = scene.dataset.activity;
    let next = previous;
    while (next === previous) next = activities[Math.floor(Math.random() * activities.length)];
    scene.dataset.activity = next;
    scene.querySelector('[data-jail-mood]').textContent = moods[next];
  },9000 + Math.random() * 4000);
  return () => view.clearInterval(timer);
}

// Original limb paths from src/components/circles/WallStickman.tsx. A drawing
// unit equals 1% of the portrait diameter, keeping the neck behind the head.
const wallPoses = {
  sitting: { height:75, paths:[
    'M50 10 Q50 26 56 38',
    'M51 21 Q44 29 39 33 L25 39 Q22 38 19 41',
    'M51 21 L62 30 Q66 33 71 32 L80 32 Q84 31 86 34',
    'M56 38 Q51 36 46 37 Q42 37 42 42 L43 58 Q43 61 40 62 L36 63',
    'M56 38 Q43 33 32 37 Q29 38 29 43 L27 63 Q27 66 23 67 L19 68',
  ]},
  climbing: { height:94, paths:[
    'M51 9 Q51 23 42 36 L34 46',
    'M48 23 L31 29 Q27 30 25 34 L15 47 Q12 47 11 51',
    'M48 23 Q57 29 68 27 Q72 27 74 22 L85 2 Q88 -1 90 1 L91 5',
    'M34 46 L23 59 Q20 63 18 69 L13 83 Q12 86 9 86 L5 86',
    'M34 46 L51 56 Q55 59 51 63 L39 74 Q37 76 40 79 L44 81',
  ]},
  cheering: { height:129, paths:[
    'M50 10 Q53 31 49 59',
    'M51 26 L28 25 Q22 25 18 18 L9 4 Q5 2 4 -5 M9 4 Q10 2 10 0',
    'M51 26 L73 24 Q80 23 84 15 L93 1 Q97 -1 97 -8 M93 1 Q91 -1 91 -4',
    'M49 59 Q39 74 34 84 L26 116 Q25 121 21 123 L14 124',
    'M49 59 L68 77 Q73 81 72 87 L70 114 Q70 119 75 118 L81 117',
  ]},
  skipping: { height:96, paths:[
    'M49 9 Q47 27 53 45',
    'M48 22 L29 28 Q25 29 21 26 L10 18 Q5 18 2 14 M10 18 L8 13',
    'M48 22 L66 18 Q71 17 74 12 L82 3 Q84 -1 88 -1',
    'M53 45 L44 63 Q42 66 43 70 L47 85 Q48 90 52 89 L59 88',
    'M53 45 L70 40 Q75 38 77 44 L81 58 Q82 62 85 61 L91 58',
  ]},
};

function wallFigure(pose, avatar, color) {
  const drawing = wallPoses[pose];
  return `<div class="showcase-wall-figure" data-pose="${pose}" aria-hidden="true"><div class="showcase-wall-head" style="border-color:${color}"><img src="./assets/${avatar}.webp" alt="" loading="lazy" decoding="async"></div><svg class="showcase-wall-limbs" viewBox="0 0 100 ${drawing.height}" width="100" height="${drawing.height}" fill="none" stroke="currentColor" stroke-width="4.1" stroke-linecap="round" stroke-linejoin="round" focusable="false">${drawing.paths.map(path=>`<path d="${path}"/>`).join('')}</svg></div>`;
}

/** Display-only, sample Circle Wall. Its composition adapts the actual photo
 * wall to a wide marketing section; the drawings and photos stay app-native. */
export function circleWall() {
  return `<div class="showcase-wall" role="img" aria-label="Sample Circle Wall: friends sharing chai, a rooftop evening, spoon karaoke and the taxi home, surrounded by their portrait-headed stickmen">
    <div class="showcase-wall-print showcase-wall-print--chai"><img src="./assets/chai-toast.webp" alt="" loading="lazy" decoding="async"></div>
    <div class="showcase-wall-print showcase-wall-print--rooftop"><img src="./assets/circle-cover.webp" alt="" loading="lazy" decoding="async"></div>
    <div class="showcase-wall-print showcase-wall-print--karaoke"><img src="./assets/spoon-karaoke.webp" alt="" loading="lazy" decoding="async"></div>
    <div class="showcase-wall-print showcase-wall-print--taxi"><img src="./assets/taxi-home.webp" alt="" loading="lazy" decoding="async"></div>
    ${wallFigure('sitting','mira','#ed9db9')}
    ${wallFigure('climbing','arjun','#e9ce75')}
    ${wallFigure('cheering','rohan','#83bcec')}
    ${wallFigure('skipping','tara','#d5c4ed')}
  </div>`;
}

/** FriendCircleScreen's portrait-headed crew, ready to overlap a cover photo. */
export function circleHomeCast() {
  const cast = [
    {label:'Mira',avatar:'./assets/mira.webp',color:'#d5c4ed'},
    {label:'Arjun',avatar:'./assets/arjun.webp',color:'#83bcec'},
    {label:'Tara',avatar:'./assets/tara.webp',color:'#ed9db9'},
    {label:'Rohan',avatar:'./assets/rohan.webp',color:'#e9ce75'},
  ];
  return `<div class="circle-home-cast" role="img" aria-label="Four sample Circle friends with portrait heads and waving stickman bodies">${cast.map(person=>`<span class="circle-home-cast-person">${stickman(person)}</span>`).join('')}</div>`;
}
