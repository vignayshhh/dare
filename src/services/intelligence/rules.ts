import type { IntelligenceCategory, IntelligenceLanguage, IntelligenceRule, SubjectHint } from './types';

type Cue = [id: string, category: IntelligenceCategory, language: IntelligenceLanguage,
  strength: IntelligenceRule['strength'], subject: SubjectHint, source: string, evidence: string];

// A rule expresses a relationship between speech act, actor and outcome. These
// bounded slots admit new objects and word orders without a Cartesian phrase list.
const F = {
  object: String.raw`[a-z][a-z'-]*(?:\s+[a-z][a-z'-]*){0,5}`,
  action: String.raw`(?:bring|buy|cover|sort|arrange|book|send|finish|prepare|handle|make|pay\s+for|cook|sponsor)`,
  contest: String.raw`(?:win|lose|finish|complete|score|beat|come\s+last|get\s+placed)`,
  participantAction: String.raw`(?:do|finish|make|book|carry|bring|handle|cover|take|cook|drive|pick\s+up|score|win|lose)`,
  activeVerb: String.raw`[a-z][a-z'-]{2,24}`,
  activeObject: String.raw`(?:[a-z][a-z'-]*|them|it)(?:\s+[a-z][a-z'-]*){0,5}`,
  stake: String.raw`(?:pay|buy|cover|bring|take|handle|do|treat|sponsor|give)`,
  futureOutcome: String.raw`(?:win|lose|arrive|come|finish|get\s+placed|show\s+up|be\s+(?:first|last))`,
  event: String.raw`(?:canteen|cafe|library|museum|(?:college\s+)?fest|festival|event|party|match|meetup|trip|quiz)`,
  group: String.raw`(?:everyone|the\s+gang|the\s+circle|the\s+group|us|you|unakku|ungalukku|ellarukkum)`,
};
const segment = (max: number) => `[^.!?]{0,${max}}`;
const required = (max: number) => `(?=[^.!?]{0,${max}}[\\p{L}])[^.!?]{1,${max}}`;
const gap = (max: number) => `\\s+[^.!?]{0,${max}}?`;
const e = (id: string, category: IntelligenceCategory, strength: IntelligenceRule['strength'], subject: SubjectHint, source: string, evidence: string): Cue =>
  [id, category, 'english', strength, subject, source, evidence];
const t = (id: string, category: IntelligenceCategory, strength: IntelligenceRule['strength'], subject: SubjectHint, source: string, evidence: string): Cue =>
  [id, category, 'tanglish', strength, subject, source, evidence];

// IDs name semantic evidence. When a formerly separate spelling/order cue is
// absorbed into one grammar template, its retired ID is intentionally not
// reused; downstream diagnostics may safely compare surviving IDs over time.
const cues: Cue[] = [
  // Promise: first-person action, responsibility, or benefactive giving.
  e('promise.en.first_person_action','promise','strong','speaker',String.raw`i(?:'ll| will| am\s+going\s+to|'m\s+going\s+to)\s+(?:definitely\s+)?${F.action}\s+(?!it\b|them\b|that\b|this\b)${F.object}`, 'speaker undertakes a concrete action'),
  e('promise.en.explicit_word','promise','strong','speaker',String.raw`i\s+(?:promise|swear)\s+(?:i(?:'ll| will)\s+|to\s+)?${F.action}\s+${F.object}`, 'explicit first-person undertaking'),
  e('promise.en.explicit_action','promise','strong','speaker',String.raw`i\s+(?:promise|swear)\s+(?:i(?:'ll| will)\s+|to\s+)${F.activeVerb}\s+${F.activeObject}`, 'explicit undertaking with open action verb'),
  e('promise.en.give_word','promise','strong','speaker',String.raw`i\s+give\s+you\s+my\s+word\s*[:,-]\s*${segment(70)}\s+will\s+(?:be|arrive|get|finish|happen|reach)`, 'speaker gives word for future result'),
  e('promise.en.on_me','promise','strong','speaker',String.raw`(?:my\s+treat|${F.object}\s+(?:is|will\s+be)?\s*on\s+me|i\s+owe\s+${F.group}\s+(?:a\s+)?${F.object})`, 'speaker takes responsibility for treat'),
  e('promise.en.got_round','promise','strong','speaker',String.raw`i(?:'ve| have)\s+got\s+(?:the\s+)?next\s+${F.object}`, 'speaker takes next round'),
  e('promise.en.short_reply','promise','supporting','speaker',String.raw`i(?:'ll| will)\s+(?:do|bring|handle)\s+(?:it|them)`, 'short pronoun commitment needs reply context'),
  e('promise.en.accept_short','promise','supporting','speaker',String.raw`(?:okay|ok|seri(?:\s+da)?|kandippa)`, 'short acceptance of a direct request'),
  t('promise.ta.benefactive','promise','strong','speaker',String.raw`naan\s+(?:(?:unakku|ungalukku|ellarukkum)\s+)?${F.object}\s+(?:vaangi\s+)?(?:tharen|tharuven|vechikaren|kudukkuren)(?:\s+(?:da|dha))?`, 'speaker gives or brings something'),
  t('promise.ta.recipient_first','promise','strong','speaker',String.raw`(?:unakku|ungalukku|ellarukkum)\s+naan\s+${F.object}\s+(?:tharen|tharuven|vaangi\s+tharen)`, 'recipient before speaker offer'),
  t('promise.ta.pay','promise','strong','speaker',String.raw`naan\s+(?:dhaan\s+)?(?:${F.object}\s+)?(?:pay\s+panren|bill\s+katturen|sponsor\s+panren)`, 'speaker takes payment'),
  t('promise.ta.conditional_treat','promise','strong','speaker',String.raw`(?:placement|job|exam|result|pass)${gap(32)}(?:kedacha|vandha|aana)${gap(42)}(?:treat|party|en\s+(?:side|selavu)|naan\s+tharen)`, 'speaker offers treat after own result'),
  t('promise.ta.own_result','promise','strong','speaker',String.raw`(?:enakku\s+)?(?:job|placement|exam|result)${gap(28)}(?:kedacha|vandha|aana)${gap(42)}(?:unakku|ungalukku|ellarukkum|naan|treat|party)`, 'own future result followed by offer'),
  t('promise.ta.result_benefactive','promise','strong','speaker',String.raw`(?:result|placement|exam|job)${gap(25)}(?:vandha|kedacha|aana)${gap(45)}naan${gap(45)}(?:kondu\s+varen|vaangi\s+tharen|tharen|tharuven)`, 'own result followed by benefactive offer'),
  t('promise.ta.sworn_action','promise','strong','speaker',String.raw`i\s+swear\s*,?\s*naan${gap(45)}(?:mudichiduven|panren|tharen|tharuven)`, 'explicit Tamil undertaking'),
  t('promise.ta.explicit_future','promise','strong','speaker',String.raw`naan\s+(?:kandippa|promise)${gap(55)}(?:mudichiduven|panren|tharen|tharuven|varen)`, 'explicit future undertaking'),
  t('promise.ta.object_speaker_bring','promise','strong','speaker',String.raw`(?<object>[a-z][a-z'-]*(?:\s+[a-z][a-z'-]*){0,3})\s+naan\s+(?<action>kondu\s+varen|vaangi\s+(?:tharen|tharuven)|eduthu\s+varen)(?:\s+(?:da|dha))?`, 'object before speaker in benefactive future offer'),
  t('promise.ta.on_my_side','promise','strong','speaker',String.raw`(?:treat|party|biryani|${F.object})\s+en\s+(?:side|selavu)`, 'speaker owns expense'),
  t('promise.ta.short_reply','promise','supporting','speaker',String.raw`(?:naan\s+panren|naan\s+tharen|treat\s+confirm)`, 'short commitment needs reply context'),

  // Deal: an exchange or a stake tied to another person's outcome.
  e('deal.en.condition_exchange','deal','strong','speaker',String.raw`(?:if|when|once)\s+(?:you|your\s+team|our\s+team)\s+${F.contest}s?${segment(55)}(?:i(?:'ll| will)\s+${F.stake}|${F.object}\s+(?:is|are)\s+on\s+me)`, 'another participant condition tied to speaker stake'),
  t('deal.mix.condition_tamil_stake','deal','strong','speaker',String.raw`if\s+you\s+${F.contest}${segment(45)}naan${gap(45)}(?:tharen|tharuven|pay\s+panren)`, 'listener outcome triggers Tamil stake'),
  e('deal.en.own_loss','deal','strong','speaker',String.raw`if\s+i\s+(?:lose|come\s+last)${segment(55)}i(?:'ll| will)\s+${F.stake}\s+${F.object}`, 'speaker stakes loss in a game'),
  e('deal.en.reversed_condition','deal','strong','speaker',String.raw`i(?:'ll| will)\s+${F.stake}\s+${segment(55)}\s+if\s+you\s+${F.contest}`, 'speaker stake before condition'),
  e('deal.en.task_exchange','deal','strong','speaker',String.raw`if\s+you\s+${F.activeVerb}\s+${F.activeObject}\s*,?\s*i(?:'ll| will)\s+${F.activeVerb}\s+${F.activeObject}`, 'listener task exchanged for speaker action'),
  e('deal.en.task_exchange_reversed','deal','strong','speaker',String.raw`i(?:'ll| will)\s+${F.activeVerb}\s+${F.activeObject}\s+if\s+you\s+${F.activeVerb}\s+${F.activeObject}`, 'speaker action offered before listener task'),
  e('deal.en.reciprocal_actions','deal','strong','speaker',String.raw`you\s+${F.participantAction}${gap(50)}(?:and|then|,)\s+(?:i(?:'ll| will)\s+${F.stake}|naan${gap(35)}(?:tharen|tharuven|panren))`, 'two-sided action exchange'),
  e('deal.en.imperative_exchange','deal','strong','speaker',String.raw`(?:finish|complete|do|make|carry|book)${gap(45)}(?:and|then|,)\s+i(?:'ll| will)\s+(?:${F.stake}|get)\s+${F.object}`, 'task followed by return offer'),
  e('deal.en.two_sided','deal','strong','unknown',String.raw`if\s+i\s+${segment(45)}\s+you\s+${F.stake}\s+${segment(35)}\s+if\s+you\s+${segment(45)}\s+i\s+${F.stake}`, 'two-sided wager'),
  e('deal.en.loser_duty','deal','strong','unknown',String.raw`(?:whoever\s+(?:loses|comes\s+last)|(?:the\s+)?loser)\s+(?:has\s+to\s+|will\s+|)(?:pays?|buys?|covers?|cleans?|cooks?|carries|takes?|makes?|sings?|dances?|treats?)\s+${F.object}`, 'loser owes concrete action'),
  e('deal.en.loser_duty_with_event','deal','strong','unknown',String.raw`(?:whoever\s+(?:loses|comes\s+last)|(?:the\s+)?loser)${gap(35)}(?:has\s+to|will)\s+${F.activeVerb}\s+${F.activeObject}`, 'loser action after named contest'),
  e('deal.en.short_reply','deal','supporting','speaker',String.raw`(?:deal\s*[?,]?\s*(?:i(?:'ll| will)|naan)\s+${segment(40)}|deal\s+accepted|deal(?:\s*\?)?)`, 'agreement needs replied-to terms'),
  e('deal.en.accept_generic','deal','supporting','speaker',String.raw`(?:i\s+accept|accepted|i(?:'m|\s+am)\s+in)`, 'agreement needs explicit replied-to exchange'),
  e('deal.en.accept_short','deal','supporting','speaker',String.raw`(?:okay|ok|seri(?:\s+da)?|kandippa)`, 'short acceptance of explicit exchanged terms'),
  t('deal.ta.nee_naan','deal','strong','speaker',String.raw`(?:nee|neenga)${gap(50)}(?:pannu|panna|senja|mudicha|jeicha|win\s+panna)\s*,?\s*naan${gap(50)}(?:tharen|tharuven|panren|katturen)`, 'listener action for speaker response'),
  t('deal.ta.nee_stake','deal','strong','speaker',String.raw`(?:nee|neenga)${gap(50)}(?:mudicha|jeicha|panna|senja|win\s+panna)${gap(35)}(?:naan\s+)?(?:${F.object}\s+)?(?:vaangi\s+)?(?:tharen|tharuven|pay\s+panren|treat)`, 'listener condition tied to speaker action'),
  t('deal.ta.imperative_exchange','deal','strong','speaker',String.raw`(?:nee|neenga)${gap(50)}(?:thaa|pannu|mudichu|senju)\s*,?\s*naan${gap(55)}(?:panren|tharen|tharuven|katturen)`, 'listener imperative exchanged for speaker action'),
  t('deal.ta.win_on_me','deal','strong','speaker',String.raw`(?:nee|neenga)\s+(?:win\s+panna|jeicha)\s*,?\s*${F.object}\s+(?:is\s+)?on\s+me`, 'listener win triggers speaker stake'),
  t('deal.ta.own_loss','deal','strong','speaker',String.raw`naan\s+(?:lose|thotha|thothu)\s+(?:aana|)[^.!?]{0,35}(?:naan\s+|)${F.object}\s+(?:en\s+side|pay\s+panren|tharen)`, 'speaker stakes own loss'),
  t('deal.ta.loser_treat','deal','strong','unknown',String.raw`(?:yaaru|yaru|thothavan)${gap(30)}(?:last|lose|thotha|varangalo)${gap(30)}(?:avanga\s+)?(?:treat|pay|bill)`, 'last or losing person pays'),
  t('deal.ta.short_reply','deal','supporting','speaker',String.raw`(?:seri\s+da\s+deal|deal\s+(?:ah|aa|da)\??)`, 'short agreement needs reply context'),

  // Dare: direct second-person challenge, without an exchange stake.
  e('dare.en.explicit','dare','strong','mention',String.raw`(?:i\s+dare\s+you\s+to|i\s+challenge\s+you\s+to|dare\s+you\s+to)\s+${required(90)}`, 'direct challenge'),
  e('dare.en.bet_cannot','dare','strong','mention',String.raw`bet\s+you\s+(?:can't|cannot|won't)\s+${F.participantAction}\s+${segment(65)}`, 'negative ability challenge'),
  e('dare.en.bet_open_action','dare','strong','mention',String.raw`bet\s+you\s+(?:can't|cannot|won't)\s+(?!(?:believe|guess|imagine|remember)\b)${F.activeVerb}\s+${F.activeObject}`, 'direct negative ability challenge with open action'),
  e('dare.en.prove','dare','strong','mention',String.raw`(?:prove\s+you\s+can|show\s+us\s+you\s+can|reckon\s+you\s+can)\s+${segment(65)}(?:\?\s*prove\s+it)?`, 'ability proof challenge'),
  e('dare.en.ability_reply','dare','strong','mention',String.raw`you\s+said\s+you\s+can${segment(55)}\?\s*(?:show\s+us|prove\s+it)\s+then`, 'ability claim challenged directly'),
  e('dare.en.if_you_dare','dare','strong','mention',String.raw`(?:do|sing|dance|try|finish|make)\s+${segment(55)}\s+if\s+you\s+dare`, 'action framed as dare'),
  e('dare.en.challenge_label','dare','strong','mention',String.raw`challenge\s+(?:for\s+you|da)\s*:\s*${required(85)}`, 'labeled challenge with action'),
  e('dare.en.short_reply','dare','supporting','reply',String.raw`(?:prove\s+it\s+then|show\s+us\s+then)`, 'brief challenge needs reply context'),
  e('dare.en.acceptance','dare','supporting','speaker',String.raw`challenge\s+accepted`, 'speaker accepts a challenge in reply'),
  e('dare.en.accept_generic','dare','supporting','speaker',String.raw`(?:i\s+accept|accepted|i(?:'m|\s+am)\s+in)`, 'acceptance needs explicit replied-to challenge'),
  e('dare.en.accept_short','dare','supporting','speaker',String.raw`(?:okay|ok|seri(?:\s+da)?|kandippa)`, 'short acceptance of direct challenge'),
  t('dare.ta.unnala_mudiyuma','dare','strong','mention',String.raw`unnala${gap(70)}(?:panna|senja|seiya|solve\s+panna|identify\s+panna)\s+mudiyuma`, 'listener ability challenge'),
  t('dare.ta.mudinja_imperative','dare','strong','mention',String.raw`mudinja\s+${segment(65)}\s+(?:iru|pannu|kaatu|sollu|pesu)`, 'if able, do the action'),
  t('dare.ta.demonstrate','dare','strong','mention',String.raw`(?:nee\s+|mudinja\s+)?${segment(45)}\s+(?:panni|senju|paadi|solli)\s+kaatu(?:\s+da)?`, 'show a concrete action'),
  t('dare.ta.guts','dare','strong','mention',String.raw`unakku\s+(?:guts|dhairiyam)\s+(?:irukka|irundha${gap(50)}(?:pannu|pesu|kaatu|sollu|paadu))`, 'courage challenge'),
  t('dare.ta.short_reply','dare','supporting','reply',String.raw`(?:challenge\s+(?:da|ah|aa)|panna\s+mudinja\s+pannu)`, 'brief challenge needs reply context'),

  // Prediction: a future uncertain social outcome, not a routine status query.
  e('prediction.en.who_future','prediction','strong','unknown',String.raw`(?:who|which\s+team)\s+(?:will|is\s+going\s+to|do\s+(?:you|we)\s+(?:think|reckon)\s+will|'s\s+gonna)${gap(40)}(?:win|lose|first|last|placed|offer|late|winner)`, 'asks about future ranked outcome'),
  e('prediction.en.who_rank','prediction','strong','unknown',String.raw`who(?:'s\s+gonna|\s+(?:will|is\s+going\s+to|do\s+you\s+reckon\s+will))\s+(?:be\s+)?(?:the\s+)?(?:first|last)\s+${segment(50)}`, 'future social rank question'),
  t('prediction.mix.who_tamil_future','prediction','strong','unknown',String.raw`who\s+do\s+you\s+think${gap(30)}(?:late|first|last|mudhala)${gap(25)}(?:varuva|varuvaanga|jeippa)`, 'English question with Tamil future outcome'),
  e('prediction.en.guess_outcome','prediction','strong','unknown',String.raw`(?:guess\s+who|let(?:'s| us)\s+predict\s+who|place\s+your\s+bets\s*,?\s*who)\s+${segment(50)}\s+(?:win|lose|first|last|placed|late)`, 'group prediction game'),
  e('prediction.en.explicit_person','prediction','strong','mention',String.raw`(?:i\s+(?:bet|predict)|i(?:'m|\s+am)\s+calling\s+it|calling\s+it\s+now|my\s+(?:prediction|pick|money\s+is\s+on))\s*[:,-]?\s*${segment(60)}\s+(?:win|wins|winner|lose|loses|first|last|finish|finishes|placed|arrive|arrives|show\s+up)`, 'speaker makes named future call'),
  e('prediction.en.betting_future','prediction','strong','mention',String.raw`i(?:'m|\s+am)\s+betting\s+[a-z][a-z'-]{1,24}\s+will\s+be\s+(?:first|last)\s+${required(50)}`, 'speaker calls future rank'),
  e('prediction.en.my_pick','prediction','strong','mention',String.raw`my\s+pick\s+for\s+${segment(45)}\s+(?:winner|loser|first\s+place)\s+is\s+[a-z][a-z'-]{1,24}`, 'speaker picks future winner'),
  e('prediction.en.weak_guess','prediction','supporting','unknown',String.raw`(?:i\s+think|maybe|probably)\s+${segment(35)}\s+(?:will|might)\s+${F.futureOutcome}`, 'ordinary speculation needs related reply'),
  t('prediction.ta.yaaru_rank','prediction','strong','unknown',String.raw`yaaru${gap(40)}(?:first|last|late|mudhala|placement)${gap(25)}(?:varuva|varuvaanga|pannuva|vaanguva|jeippa)`, 'who takes future rank'),
  t('prediction.ta.rank_followed_future','prediction','strong','unknown',String.raw`(?:yaaru|yaru)\s+(?:first|last|mudhala)${gap(35)}(?:varuva|varuvaanga|pannuva|vaanguva|jeippa)`, 'rank question followed by future outcome'),
  t('prediction.ta.rank_reversed','prediction','strong','unknown',String.raw`(?:first|last|mudhala)\s+yaaru${gap(35)}(?:varuva|varuvaanga|jeippa|pannuva)`, 'rank before participant question'),
  t('prediction.ta.yaaru_outcome','prediction','strong','unknown',String.raw`(?:yaaru|yaru)\s+(?:win|lose|jeika|thokka)\s+pannuva`, 'who wins or loses'),
  t('prediction.ta.guess_person','prediction','strong','mention',String.raw`(?:naan\s+guess\s+panren|en\s+prediction\s*:)\s+${segment(45)}\s+(?:first|last|win|jeippa|varuva|varuvaan)`, 'speaker makes named outcome call'),
  t('prediction.ta.group_guess','prediction','strong','unknown',String.raw`(?:match\s+la\s+)?yaaru\s+${segment(30)}\s+nu\s+(?:nenaikreenga|ninaikreenga|guess\s+pannunga|paapom)`, 'group invited to guess outcome'),
  t('prediction.ta.weak_guess','prediction','supporting','unknown',String.raw`(?:enakku\s+thonudhu|naan\s+ninaikuren)\s+${segment(40)}`, 'personal guess needs reply context'),

  // Rumour: public event/place schedule and menu claims only; the separate
  // allowlist gate rejects unknown words, people, sensitive topics and scripts.
  e('rumour.en.source_before_event','rumour','strong','unknown',String.raw`(?:heard(?:\s+a\s+rumou?r)?|rumou?r\s+has\s+it|word\s+is|apparently|people\s+are\s+saying|someone\s+said)\s+(?:that\s+)?(?:the\s+)?${F.event}\s+${segment(65)}`, 'uncertain public event update'),
  e('rumour.en.verification_question','rumour','strong','unknown',String.raw`(?:is\s+it\s+true\s+)?(?:the\s+)?${F.event}\s+${segment(50)}\s*(?:\?|,\s*unconfirmed|,\s*anyone\s+confirm)`, 'asks to verify event update'),
  e('rumour.en.place_question','rumour','strong','unknown',String.raw`is\s+(?:the\s+)?${F.event}\s+(?:really\s+)?(?:closing|shutting|opening|moving)\s+${segment(40)}`, 'uncertain public-place schedule'),
  e('rumour.en.weak','rumour','supporting','unknown',String.raw`(?:apparently|heard\s+about|kelvi\s+patten)\s+(?:the\s+)?${F.event}`, 'event chatter needs reply context'),
  t('rumour.ta.event_report','rumour','strong','unknown',String.raw`(?:${F.event}|campus\s+fest)\s+${segment(55)}\s+nu\s+(?:kelvi\s+patten|ketten|solraanga|kelvi)`, 'reported public event update'),
  t('rumour.ta.event_question','rumour','strong','unknown',String.raw`(?:${F.event}|campus\s+fest)\s+${segment(55)}\s+(?:unmaiya|nijama|confirm\s+aa)`, 'asks to verify public event'),
  t('rumour.ta.explicit','rumour','strong','unknown',String.raw`oru\s+rumou?r\s+irukku\s*,?\s*${F.event}\s+${segment(55)}`, 'explicit public event rumour'),
  t('rumour.ta.weak','rumour','supporting','unknown',String.raw`(?:indha|intha)\s+${F.event}\s+news\s+(?:unmaiya|nijama)`, 'event rumour needs reply context'),

  // Verdict: explicit collective choice or judgement, with topic on either side.
  e('verdict.en.group_vote','verdict','strong','unknown',String.raw`(?:should\s+we|shall\s+we|let(?:'s| us)|everyone|the\s+circle|the\s+group|circle\s+jury|jury)\s*,?\s*(?:vote|decide|judge)\s+(?:on|whether|this|:)\s*${segment(80)}`, 'collective decision request'),
  e('verdict.en.group_vote_issue','verdict','strong','unknown',String.raw`(?:everyone|circle|jury)\s*,?\s*(?:vote|decide|judge)\s*(?::|whether)\s*${required(90)}`, 'group vote or judgment on stated issue'),
  e('verdict.en.settle_argument','verdict','strong','unknown',String.raw`let(?:'s| us)\s+settle${gap(55)}with\s+a\s+vote\s*:\s*${required(80)}`, 'group dispute resolved by vote'),
  e('verdict.en.settle_vote','verdict','strong','unknown',String.raw`settle\s+this\s+with\s+a\s+vote\s*:\s*${segment(80)}`, 'explicit group vote request'),
  e('verdict.en.topic_then_vote','verdict','strong','unknown',String.raw`(?:settle\s+(?:this|our\s+argument)(?:\s+for\s+us)?\s*[:,-]\s*)?${segment(80)}\?\s*(?:everyone\s+vote|vote|let\s+the\s+circle\s+decide)`, 'topic question followed by Circle vote'),
  e('verdict.en.explicit_verdict','verdict','strong','unknown',String.raw`(?:what(?:'s|\s+is)\s+(?:(?:the\s+)?circle's\s+|the\s+|your\s+|everyone's\s+)?verdict\s+(?:on|about)|(?:we\s+need\s+a\s+)?(?:circle\s+)?verdict\s*[:,])\s*${segment(75)}`, 'explicit verdict request'),
  e('verdict.en.jury_question','verdict','strong','unknown',String.raw`(?:circle\s+jury|jury|circle\s*,?\s*decide)\s*[:,]\s*${segment(80)}\?`, 'Circle jury question'),
  e('verdict.en.short_reply','verdict','supporting','unknown',String.raw`(?:let(?:'s| us)\s+put\s+it\s+to\s+a\s+vote|vote\s+on\s+it|verdict\s*\?)`, 'brief vote cue needs reply context'),
  t('verdict.ta.group_vote','verdict','strong','unknown',String.raw`(?:ellam|ellarum|circle(?:\s+la)?|neengale)${gap(50)}(?:vote|decide|judge)\s+pannunga`, 'group asked to vote'),
  t('verdict.ta.vote_imperative','verdict','strong','unknown',String.raw`(?:vote|decide|judge)\s+(?:pannunga|podunga)\s*:\s*${segment(80)}`, 'vote requested before alternatives'),
  t('verdict.ta.vote_after_question','verdict','strong','unknown',String.raw`[^.!?]{4,80}\?\s*(?:ellarum|neengale|circle\s+la)?\s*(?:vote\s+(?:pannunga|podunga)|decide\s+pannunga)`, 'topic question followed by collective choice'),
  t('verdict.ta.vote_after_topic','verdict','strong','unknown',String.raw`[^.!?]{4,80},\s*(?:ellarum\s+)?vote\s+podunga`, 'topic followed by vote request'),
  t('verdict.ta.topic_then_vote','verdict','strong','unknown',String.raw`(?:idhu|indha|intha)\s+${segment(65)}\?\s*(?:circle\s+)?(?:vote\s+(?:pannunga|podunga)|decide\s+pannunga)(?:\s+da)?`, 'topic question followed by vote'),
  t('verdict.ta.verdict_request','verdict','strong','unknown',String.raw`(?:circle\s*,?\s*)?(?:verdict|theerpu)\s+(?:enna|sollunga|venum|da)\s*[:,]?\s*${segment(60)}`, 'explicit verdict request'),
  t('verdict.ta.short_reply','verdict','supporting','unknown',String.raw`(?:vote\s+pannalama|decide\s+pannalama)`, 'brief vote cue needs reply context'),
];

function compile(source: string): RegExp {
  // Lookarounds test the surrounding code point rather than consuming it; this
  // preserves contractions, trailing particles, punctuation and emoji.
  return new RegExp(`(?<![\\p{L}\\p{M}\\p{N}_])(?:${source})(?![\\p{L}\\p{M}\\p{N}_])`, 'iu');
}
const all: IntelligenceRule[] = cues.map(([id,category,language,strength,subjectHint,source,evidence]) =>
  ({ id,category,language,strength,subjectHint,evidence,pattern:compile(source) }));
if (new Set(all.map(rule => rule.id)).size !== all.length) throw new Error('Duplicate Darren rule ID');
export const intelligenceRules = all.filter(rule => rule.strength === 'strong');
export const supportingRules = all.filter(rule => rule.strength === 'supporting');
export const ruleCounts = Object.fromEntries((['promise','deal','dare','prediction','rumour','verdict'] as const).map(category => [category, {
  english: intelligenceRules.filter(rule => rule.category === category && rule.language === 'english').length,
  tanglish: intelligenceRules.filter(rule => rule.category === category && rule.language === 'tanglish').length,
  supporting: supportingRules.filter(rule => rule.category === category).length,
}]));
