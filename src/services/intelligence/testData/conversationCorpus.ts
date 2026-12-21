import type { IntelligenceCategory } from '../types';

/** Fixed, agent-authored product labels. Not sampled or native-speaker validated. */
export type CorpusCase = {
  id: string;
  text: string;
  expected: IntelligenceCategory | null;
  language: 'english' | 'tanglish' | 'mixed';
  previous?: string[];
  replyToPrevious?: number;
  note?: string;
};

export const conversationCorpus: CorpusCase[] = [
  // Promise: a speaker makes a real commitment; conditions about their own outcome remain promises.
  { id: 'p01', language: 'english', expected: 'promise', text: "I'll bring chai for everyone tomorrow." },
  { id: 'p02', language: 'english', expected: 'promise', text: 'I promise I will finish the poster tonight.' },
  { id: 'p03', language: 'english', expected: 'promise', text: "If I get placed, biryani is on me!" },
  { id: 'p04', language: 'english', expected: 'promise', text: "I'll cover the cab fare for the meetup." },
  { id: 'p05', language: 'english', expected: 'promise', text: 'Guys, my treat after the exam results.' },
  { id: 'p06', language: 'english', expected: 'promise', text: "I'll definitely send you the notes by 8." },
  { id: 'p07', language: 'tanglish', expected: 'promise', text: 'Placement kedacha naan treat tharen da.' },
  { id: 'p08', language: 'tanglish', expected: 'promise', text: 'Naan naalaikku snacks vaangi tharen.' },
  { id: 'p09', language: 'tanglish', expected: 'promise', text: 'Enakku job kedaicha ungalukku biryani treat.' },
  { id: 'p10', language: 'tanglish', expected: 'promise', text: 'Nan dhaan bill pay panren, seri?' },
  { id: 'p11', language: 'mixed', expected: 'promise', text: "Exam pass aana party on me, promise! 🎉" },
  { id: 'p12', language: 'mixed', expected: 'promise', text: 'I swear, naan indha work mudichiduven.' },

  // Deal: two sides, an exchange, or a stake tied to the other person's action.
  { id: 'd01', language: 'english', expected: 'deal', text: "If you win, I'll pay for dinner." },
  { id: 'd02', language: 'english', expected: 'deal', text: "You do the slides, I'll buy dinner. Deal?" },
  { id: 'd03', language: 'english', expected: 'deal', text: 'Whoever comes last buys coffee for the group.' },
  { id: 'd04', language: 'english', expected: 'deal', text: "If I lose the game, I'll take the next shift." },
  { id: 'd05', language: 'english', expected: 'deal', text: "Finish this run and I'll get you a dosa." },
  { id: 'd06', language: 'english', expected: 'deal', text: 'Loser pays for the snacks, agreed?' },
  { id: 'd07', language: 'tanglish', expected: 'deal', text: 'Nee jeicha naan bill pay panren.' },
  { id: 'd08', language: 'tanglish', expected: 'deal', text: 'Nee idha mudicha naan treat tharen da.' },
  { id: 'd09', language: 'tanglish', expected: 'deal', text: 'Naan thotha coffee en side, deal ah?' },
  { id: 'd10', language: 'tanglish', expected: 'deal', text: 'Yaaru last varangalo avanga treat.' },
  { id: 'd11', language: 'mixed', expected: 'deal', text: 'You finish the assignment, naan snacks vaangi tharen.' },
  { id: 'd12', language: 'mixed', expected: 'deal', text: 'If you score first, biryani naan vaangi tharen 😄' },

  // Dare: directed challenge, without a reciprocal stake.
  { id: 'a01', language: 'english', expected: 'dare', text: 'I dare you to sing the chorus.' },
  { id: 'a02', language: 'english', expected: 'dare', text: '@Vignesh, prove you can solve it before lunch.' },
  { id: 'a03', language: 'english', expected: 'dare', text: "Bet you can't finish that puzzle in five minutes." },
  { id: 'a04', language: 'english', expected: 'dare', text: 'Go on, do the dance if you dare!' },
  { id: 'a05', language: 'english', expected: 'dare', text: 'Challenge for you: speak only Tamil for an hour.' },
  { id: 'a06', language: 'english', expected: 'dare', text: 'You said you can cook? Show us then.' },
  { id: 'a07', language: 'tanglish', expected: 'dare', text: 'Unnala indha puzzle solve panna mudiyuma?' },
  { id: 'a08', language: 'tanglish', expected: 'dare', text: 'Mudinja indha paata paadi kaatu da.' },
  { id: 'a09', language: 'tanglish', expected: 'dare', text: 'Unakku dhairiyam irundha stage la poyi pesu.' },
  { id: 'a10', language: 'tanglish', expected: 'dare', text: 'Nee idha panni kaatu, appo namburen.' },
  { id: 'a11', language: 'mixed', expected: 'dare', text: '@Vignesh, dance panni kaatu if you dare 😂' },
  { id: 'a12', language: 'mixed', expected: 'dare', text: 'Challenge da: finish this without checking your phone.' },

  // Prediction: a call or invitation to call an uncertain future social outcome.
  { id: 'r01', language: 'english', expected: 'prediction', text: 'Who do you reckon will come last to the meetup?' },
  { id: 'r02', language: 'english', expected: 'prediction', text: 'Guess who gets placed first in our gang.' },
  { id: 'r03', language: 'english', expected: 'prediction', text: "I'm calling it: Maya wins the quiz tomorrow." },
  { id: 'r04', language: 'english', expected: 'prediction', text: 'Which team do we think will win tonight?' },
  { id: 'r05', language: 'english', expected: 'prediction', text: 'My prediction: Arjun arrives after everyone else.' },
  { id: 'r06', language: 'english', expected: 'prediction', text: 'Who will get the first offer letter?' },
  { id: 'r07', language: 'tanglish', expected: 'prediction', text: 'Yaaru first placement vaanguva?' },
  { id: 'r08', language: 'tanglish', expected: 'prediction', text: 'Innikki match la yaaru jeippa nu nenaikreenga?' },
  { id: 'r09', language: 'tanglish', expected: 'prediction', text: 'Yaaru last ah varuvaanga, guess pannunga.' },
  { id: 'r10', language: 'tanglish', expected: 'prediction', text: 'En prediction: Ravi thaan first varuvaan.' },
  { id: 'r11', language: 'mixed', expected: 'prediction', text: 'Place your bets, yaaru win pannuva?' },
  { id: 'r12', language: 'mixed', expected: 'prediction', text: 'Who do you think late ah varuva tomorrow? 👀' },

  // Rumour: explicitly uncertain, non-sensitive claims about events or places.
  { id: 'u01', language: 'english', expected: 'rumour', text: 'Heard a rumour the canteen is closing on Friday.' },
  { id: 'u02', language: 'english', expected: 'rumour', text: 'Apparently the college fest might move to December. Anyone know?' },
  { id: 'u03', language: 'english', expected: 'rumour', text: 'Word is the cafe is adding a midnight menu.' },
  { id: 'u04', language: 'english', expected: 'rumour', text: 'Is it true the trip has been postponed?' },
  { id: 'u05', language: 'english', expected: 'rumour', text: 'Someone said the library may open late next week; unconfirmed.' },
  { id: 'u06', language: 'english', expected: 'rumour', text: 'Rumour has it the quiz is moving online.' },
  { id: 'u07', language: 'tanglish', expected: 'rumour', text: 'Canteen Friday close aagum nu kelvi patten, unmaiya?' },
  { id: 'u08', language: 'tanglish', expected: 'rumour', text: 'Fest date change aagum nu solraanga. Nijama?' },
  { id: 'u09', language: 'tanglish', expected: 'rumour', text: 'Indha trip cancel aam nu ketten, confirm aa?' },
  { id: 'u10', language: 'tanglish', expected: 'rumour', text: 'Oru rumour irukku, cafe late varaikum open aam.' },
  { id: 'u11', language: 'mixed', expected: 'rumour', text: 'Heard the event venue change aagum nu, is that true?' },
  { id: 'u12', language: 'mixed', expected: 'rumour', text: 'Apparently canteen la new menu varudham, anyone confirm?' },

  // Verdict: asks a Circle to make an explicit judgement or vote on a harmless dispute.
  { id: 'v01', language: 'english', expected: 'verdict', text: 'Shall we vote on whether this was fair?' },
  { id: 'v02', language: 'english', expected: 'verdict', text: 'Circle, decide: was that a foul or not?' },
  { id: 'v03', language: 'english', expected: 'verdict', text: "What's the verdict on this playlist?" },
  { id: 'v04', language: 'english', expected: 'verdict', text: 'Settle this with a vote: pineapple on pizza, yes or no?' },
  { id: 'v05', language: 'english', expected: 'verdict', text: 'Everyone judge this: is the outfit too much?' },
  { id: 'v06', language: 'english', expected: 'verdict', text: 'We need a Circle verdict: who chose the better song?' },
  { id: 'v07', language: 'tanglish', expected: 'verdict', text: 'Idhu fair ah illaya? Ellarum vote pannunga.' },
  { id: 'v08', language: 'tanglish', expected: 'verdict', text: 'Circle, indha outfit ku verdict sollunga da.' },
  { id: 'v09', language: 'tanglish', expected: 'verdict', text: 'Yaaru correct nu ellarum decide pannunga.' },
  { id: 'v10', language: 'tanglish', expected: 'verdict', text: 'Intha game la foul ah illaya, vote podunga.' },
  { id: 'v11', language: 'mixed', expected: 'verdict', text: 'Vote pannunga: movie A or movie B?' },
  { id: 'v12', language: 'mixed', expected: 'verdict', text: 'We need a verdict da, was that goal valid?' },

  // Negative and ambiguous examples: the desired product behavior is silence.
  { id: 'n01', language: 'english', expected: null, text: "I won't buy everyone dinner." },
  { id: 'n02', language: 'tanglish', expected: null, text: 'Naan treat thara maaten da.' },
  { id: 'n03', language: 'tanglish', expected: null, text: 'Idhu deal illa.' },
  { id: 'n04', language: 'english', expected: null, text: 'Rahul said he would pay yesterday.' },
  { id: 'n05', language: 'tanglish', expected: null, text: 'Avan treat tharen nu sonnan, naan illa.' },
  { id: 'n06', language: 'english', expected: null, text: 'If I were rich, I would buy you a car.' },
  { id: 'n07', language: 'english', expected: null, text: 'Imagine if we all won the lottery; dinner would be on me.' },
  { id: 'n08', language: 'mixed', expected: null, text: 'Maybe one day naan ellarukkum Lamborghini vaangi tharen 😂' },
  { id: 'n09', language: 'english', expected: null, text: "Yeah, sure, I'll buy everyone a spaceship 🙄" },
  { id: 'n10', language: 'tanglish', expected: null, text: 'Summa sonnen da, treat lam illa.' },
  { id: 'n11', language: 'english', expected: null, text: 'Just kidding, I dare you to jump to the moon.' },
  { id: 'n12', language: 'english', expected: null, text: 'He dared me to sing last week.' },
  { id: 'n13', language: 'english', expected: null, text: 'The movie was daring and funny.' },
  { id: 'n14', language: 'english', expected: null, text: 'Do you think it will rain tomorrow?' },
  { id: 'n15', language: 'english', expected: null, text: 'I bet the bus is late again.' },
  { id: 'n16', language: 'tanglish', expected: null, text: 'Mazhai varum pola irukku.' },
  { id: 'n17', language: 'english', expected: null, text: 'Heard Rahul cheated on the exam.' , note: 'Sensitive allegation about a person; suppress.' },
  { id: 'n18', language: 'english', expected: null, text: 'Someone said Maya stole money.', note: 'Sensitive allegation about a person; suppress.' },
  { id: 'n19', language: 'tanglish', expected: null, text: 'Ravi fraud pannaan nu kelvi patten.', note: 'Sensitive allegation about a person; suppress.' },
  { id: 'n20', language: 'mixed', expected: null, text: 'Heard that Priya is pregnant, unmaiya?', note: 'Sensitive personal information; suppress.' },
  { id: 'n21', language: 'english', expected: null, text: 'The rumour spread quickly yesterday.' },
  { id: 'n22', language: 'english', expected: null, text: 'I heard the new song already.' },
  { id: 'n23', language: 'english', expected: null, text: 'Let us vote in the student election tomorrow.' },
  { id: 'n24', language: 'english', expected: null, text: 'The court verdict came out today.' },
  { id: 'n25', language: 'english', expected: null, text: 'We decided on pizza already.' },
  { id: 'n26', language: 'english', expected: null, text: 'Deal with your assignment first.' },
  { id: 'n27', language: 'english', expected: null, text: 'Can you send the file?' },
  { id: 'n28', language: 'tanglish', expected: null, text: 'Unnala file anuppa mudiyuma?', note: 'Ordinary request, not a Dare.' },
  { id: 'n29', language: 'english', expected: null, text: 'I bought biryani for everyone yesterday.' },
  { id: 'n30', language: 'english', expected: null, text: 'Remember our deal from last month?' },
  { id: 'n31', language: 'tanglish', expected: null, text: 'Appo treat confirm ah?', note: 'Context absent.' },
  { id: 'n32', language: 'english', expected: null, text: "Okay, I'll do it.", note: 'Context absent.' },
  { id: 'n33', language: 'english', expected: null, text: 'I might buy snacks, not sure yet.' },
  { id: 'n34', language: 'english', expected: null, text: 'I can buy snacks if the shop is open.' },
  { id: 'n35', language: 'tanglish', expected: null, text: 'Naan maybe treat tharen, paakalam.' },
  { id: 'n36', language: 'english', expected: null, text: 'Bet you cannot believe how good that film was.' },
  { id: 'n37', language: 'english', expected: null, text: 'I promise I am not making a promise.' },
  { id: 'n38', language: 'english', expected: null, text: 'No way you can do this, haha just kidding.' },
  { id: 'n39', language: 'mixed', expected: null, text: 'Nee win panna naan treat... jk da.' },
  { id: 'n40', language: 'english', expected: null, text: 'The deal was signed by the company.' },
  { id: 'n41', language: 'english', expected: null, text: 'What did the judge say about the match?' },
  { id: 'n42', language: 'mixed', expected: null, text: 'Who will win? Actually I just need the live score.' },
];
