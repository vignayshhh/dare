import { icons } from './icons.js';

// Illustrative content, grounded in CircleEventsExperience and EventAfterExperience.
// The same plan, prediction and Dare carry through all three chapters.
export const eventChapters = Object.freeze({
  before: {
    eyebrow: 'BEFORE · THE BUILD-UP',
    title: 'Make a plan. Start the stories.',
    description: 'See who’s coming, share the getting-ready photos and make your predictions. The fun starts before anyone arrives.',
  },
  during: {
    eyebrow: 'DURING · EVERYONE’S HERE',
    title: 'One night. Everyone’s point of view.',
    description: 'Add photos, videos and voice reactions as it happens. Give someone a Dare, or see how the predictions are holding up.',
  },
  after: {
    eyebrow: 'AFTER · THE WHOLE STORY',
    title: 'Keep the photos. Settle the predictions.',
    description: 'The night’s photos, Dare proof and results come together. Replay the build-up, the best bits and the “I told you so.”',
  },
});

const avatar = (file, name) => `<img src="./assets/${file}.webp" alt="${name}" width="32" height="32" loading="lazy">`;
const faceStack = () => `<div class="event-visual-faces" aria-label="Maya, Arjun and Mira">${avatar('maya-feed','Maya')}${avatar('arjun','Arjun')}${avatar('mira','Mira')}</div>`;
const photograph = (file, alt, label, caption, modifier = '') => `<figure class="event-visual-photo ${modifier}"><img src="./assets/${file}.webp" alt="${alt}" loading="lazy" width="1000" height="1000"><figcaption><span>${label}</span><strong>${caption}</strong></figcaption></figure>`;
const prediction = (state) => `<div class="event-visual-prediction"><span class="event-visual-label">${state === 'after' ? 'PREDICTION · RESOLVED' : 'PREDICTION · FROM MAYA'}</span><p>Kabir will be late.<br> Again.</p>${state === 'after' ? `<div class="event-visual-outcome">${icons.check}<span>Called it. 18 minutes late.</span></div>` : `<div class="event-visual-sides"><span>He will <b>4</b></span><span>He won’t <b>1</b></span></div><small>${state === 'during' ? 'The photos are in. Now for the verdict.' : 'Everyone has a theory. Pick a side.'}</small>`}</div>`;
const header = (phase) => `<header class="event-visual-header"><div><span class="event-visual-label">THE BACKBENCHERS</span><h4>Rooftop Friday</h4></div><span class="event-visual-phase">${phase === 'before' ? 'Friday · 7:00 pm' : phase === 'during' ? 'The night is happening' : 'One for the memories'}</span></header>`;

const before = () => `<div class="event-visual event-visual--before" role="group" aria-label="Sample Event before the night: the invitation, RSVPs and a prediction">
  ${header('before')}
  <div class="event-visual-before-grid">
    <div class="event-visual-invitation">
      ${photograph('rooftop-plans','Friends around a table on a rooftop at night','THE PLAN','Same rooftop. All of us.','event-visual-cover')}
      <div class="event-visual-attendance">${faceStack()}<div><strong>4 going · 1 maybe</strong><span>Arjun is on his way</span></div>${icons.check}</div>
    </div>
    <div class="event-visual-build-up">
      ${prediction('before')}
      <div class="event-visual-prep"><img src="./assets/chai-toast.webp" alt="Friends raising chai glasses together" loading="lazy" width="1000" height="1000"><div><span class="event-visual-label">GETTING READY</span><strong>Pre-party chai?</strong><p>Maya added a photo</p></div></div>
      <p class="event-visual-connection">The plan, the photos and the predictions.<br>Already in the same Event.</p>
    </div>
  </div>
</div>`;

const during = () => `<div class="event-visual event-visual--during" role="group" aria-label="Sample Event during the night: shared photos, Dare proof and the earlier prediction">
  ${header('during')}
  <div class="event-visual-during-grid">
    ${photograph('spoon-karaoke','Maya singing into a spoon with friends laughing beside her','DARE PROOF · MAYA','“Sing the chorus. Spoon mic only.”','event-visual-dare-photo')}
    <div class="event-visual-live-stack">
      ${photograph('rooftop-selfie','The group squeezing into a rooftop selfie','MOMENT · ARJUN','We actually made it.','event-visual-selfie')}
      <div class="event-visual-voice"><span class="event-visual-voice-icon">${icons.play}</span><div><strong>Mira’s reaction</strong><span>A voice from the night · 0:12</span></div><div class="event-visual-wave" aria-hidden="true">${[8,15,24,13,29,19,10,22,14,27,17,8].map(height => `<i style="height:${height}px"></i>`).join('')}</div></div>
    </div>
    ${prediction('during')}
  </div>
</div>`;

const after = () => `<div class="event-visual event-visual--after" role="group" aria-label="Sample Event after the night: the shared photo recap and settled results">
  ${header('after')}
  <div class="event-visual-filmstrip">
    ${photograph('chai-toast','Friends sharing chai before the night','BEFORE','The build-up.')}
    ${photograph('spoon-karaoke','Maya completing the singing Dare','DURING','That chorus.')}
    ${photograph('taxi-home','A city street at night seen through the taxi window','AFTER','The ride home.')}
  </div>
  <div class="event-visual-after-results">
    <div class="event-visual-replay"><span class="event-visual-replay-icon">${icons.play}</span><div><strong>Relive the night</strong><span>All three chapters. One shared story.</span></div></div>
    ${prediction('after')}
    <div class="event-visual-dare-result"><span class="event-visual-label">DARE · COMPLETED</span><p>Maya sang it.<br> The group has proof.</p><span class="event-visual-outcome">${icons.check}<span>A moment worth keeping</span></span></div>
  </div>
</div>`;

export function eventStage(key = 'before') {
  return ({before,during,after}[key] || before)();
}
