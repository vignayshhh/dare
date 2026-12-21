/**
 * Exact existing DARE character markup, adapted to standalone HTML.
 * Sources: src/components/circles/StickmanBody.tsx and
 * src/components/screens/FeedScreen.tsx (FeedStickman) and the current
 * stickmanActivityScenes.ts / ChatListScreen.tsx activity attachment rig.
 * No generated artwork. Supply existing avatar assets or preserve app fallback.
 */
const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const validColor = value => /^#[0-9a-f]{3,8}$/i.test(value || '') ? value : '#f3f0e9';
const validAvatar = value => {
  const url = String(value || '').trim();
  return /^(https?:\/\/|\.?\.?\/|[a-zA-Z0-9_-]+\/)/.test(url) ? escape(url) : '';
};
const head = ({ label, avatar, color, face = false }) => {
  const src = validAvatar(avatar);
  return `<div class="dws-chat-stickman-head" style="border-color:${validColor(color)}">${src ? `<img src="${src}" alt="" loading="lazy" decoding="async">` : face ? '<span class="dws-chat-stickman-face"></span>' : escape(label.slice(0, 2).toUpperCase())}</div>`;
};

export const storyColors = ['#f3f0e9', '#38bdf8', '#fb7185', '#facc15', '#c084fc'];

// These are the actual app's attachment paths, not replacement illustrations.
const activityScenes = {
  available:{cue:'M3 18L7 15 M5 23H10'},
  sleeping:{cue:'M2 23H7L2 28H7 M6 13H12L6 19H12 M10 2H18L10 9H18'},
  'watching-tv':{right:'M8 3H16V21H8Z M11 7H13 M11 11H13 M11 15H13'},
  studying:{right:'M2 5Q7 3 12 6Q17 3 22 5V20Q17 18 12 21Q7 18 2 20Z M12 6V21'},
  gaming:{right:'M7 7H17Q20 7 21 11L23 18Q22 21 19 18L16 15H8L5 18Q2 21 1 18L3 11Q4 7 7 7Z M6 10V14 M4 12H8 M16 10H16.1 M19 13H19.1'},
  working:{right:'M4 4H20V17H4Z M1 20H23 M11 10H13'},
  music:{head:'M3 27V25A25 23 0 0 1 53 25V27 M0 25H5V38H0Z M51 25H56V38H51Z',cue:'M6 12V24Q1 22 1 26Q5 29 6 24 M6 12L15 9V20Q10 18 10 22Q14 25 15 20'},
  eating:{right:'M11 22V9 M8 2V7Q11 11 14 7V2 M11 2V7',left:'M3 10H21Q20 20 12 20Q4 20 3 10Z'},
  gym:{right:'M2 12H22 M4 6V18 M8 4V20 M16 4V20 M20 6V18',left:'M2 12H22 M4 6V18 M8 4V20 M16 4V20 M20 6V18'},
  commuting:{right:'M4 8H20V22H4Z M8 8V3H16V8'},
  partying:{cue:'M3 4L5 7 M12 13L16 11 M4 22L2 25'},
  chilling:{cue:'M2 10Q6 7 10 10T18 10 M4 17Q8 14 12 17T18 17'},
  coffee:{right:'M3 7H16V18Q10 23 3 18Z M16 9H20Q24 15 16 16 M6 3V1 M12 3V1'},
};
const statusLabels = {available:'Around',sleeping:'Sleeping','watching-tv':'Watching TV',studying:'Studying',gaming:'Gaming',working:'Working',music:'Listening',eating:'Eating',gym:'At the gym',commuting:'On the move',partying:'Out out',chilling:'Chilling',coffee:'Coffee run'};
const activityProp = (path,side) => path ? `<svg class="dws-activity-hand-prop dws-activity-hand-prop--${side}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>` : '';

export function stickman({label = '', avatar = '', color = '#f3f0e9', compact = false, animate = true, status = 'available', activityProps = false} = {}) {
  const statusId = Object.hasOwn(activityScenes,status) ? status : 'available';
  const scene = activityProps ? activityScenes[statusId] : {};
  const headphones = scene.head ? `<svg class="dws-activity-headphones" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${scene.head}"/></svg>` : '';
  const cue = scene.cue ? `<svg class="dws-activity-head-cue" viewBox="0 0 20 30" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${scene.cue.split(/ (?=M)/).filter(Boolean).map((path,index)=>`<path d="${path}" style="animation-delay:${index * -.7}s"/>`).join('')}</svg>` : '';
  return `<span class="dare-stickman"><span class="dws-chat-stickman-motion${compact ? ' is-compact' : ''}${activityProps ? ' dws-activity-stickman' : ''}" data-status="${statusId}" data-animated="${Boolean(animate)}" aria-hidden="true">${head({label, avatar, color, face:compact})}<span class="dws-chat-stickman-body"><span class="dws-chat-stickman-spine"></span><span class="dws-chat-presence-arm dws-chat-presence-arm-left">${activityProp(scene.left,'left')}</span><span class="dws-chat-presence-arm dws-chat-presence-arm-right">${activityProp(scene.right,'right')}</span><span class="dws-chat-presence-leg dws-chat-presence-leg-left"></span><span class="dws-chat-presence-leg dws-chat-presence-leg-right"></span></span>${headphones}${cue}</span></span>`;
}

/** Display-only chat presence, using the app's 48px heads and 56px body rig. */
export function presenceRail(people = []) {
  const figures = people.slice(0,4);
  return `<ul class="dws-presence-rail" aria-label="Example friend statuses" style="--presence-columns:${Math.max(1,figures.length)}">${figures.map((person,index)=> {
    const status = Object.hasOwn(statusLabels,person.status) ? person.status : 'available';
    return `<li class="dws-presence-figure">${stickman({...person,color:person.color || storyColors[index % storyColors.length],status,activityProps:true})}<span class="dws-presence-name">${escape(person.label)}</span><span class="dws-presence-status">${statusLabels[status]}</span></li>`;
  }).join('')}</ul>`;
}

export function feedStickman({label = '', avatar = '', accent = '#f3f0e9', placement = 'bottom', animate = true} = {}) {
  const position = placement === 'top' ? 'top' : 'bottom';
  const variant = Array.from(label).reduce((sum, character) => sum + character.charCodeAt(0), 0) % 4;
  return `<span class="dws-feed-stickman dws-chat-stickman-motion dws-feed-stickman-${position}" data-animated="${Boolean(animate)}" data-hand-motion="${variant}" aria-hidden="true">${head({label,avatar,color:accent,face:true})}<span class="dws-chat-stickman-body"><span class="dws-feed-story-spine"></span><span class="dws-feed-story-arm dws-feed-story-arm-left"></span><span class="dws-feed-story-arm dws-feed-story-arm-right"></span></span></span>`;
}

/** Decorative actual Feed strip. Attach website actions outside this markup. */
export function storyRail(people = []) {
  return `<div class="dare-story-rail dws-feed-stickman-shell" role="img" aria-label="DARE's avatar-headed Story rail"><div class="dws-feed-stickman-row">${people.map((person,index) => {
    const placement = person.placement || (index % 2 === 0 ? 'top' : 'bottom');
    return `<div class="dws-feed-stickman-item dws-feed-stickman-item-${placement}">${feedStickman({...person, placement, accent:person.accent || storyColors[index % storyColors.length]})}</div>`;
  }).join('')}</div></div>`;
}
