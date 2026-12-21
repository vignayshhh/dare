import type { CorpusCase } from './conversationCorpus';

/** Coordinator-authored after structural refactor; initial results recorded before
 * sharing these examples with implementation agent. Not native-speaker labels. */
export const freshValidationCorpus: CorpusCase[] = [
  {
    "id": "fresh-p1",
    "language": "english",
    "expected": "promise",
    "text": "I promise to return your camera on Monday."
  },
  {
    "id": "fresh-p2",
    "language": "english",
    "expected": "promise",
    "text": "Dinner's on me if I get promoted."
  },
  {
    "id": "fresh-p3",
    "language": "tanglish",
    "expected": "promise",
    "text": "Naan ungalukku pazham vaangi tharuven da."
  },
  {
    "id": "fresh-p4",
    "language": "mixed",
    "expected": "promise",
    "text": "Naan kandippa indha report mudichiduven, promise."
  },
  {
    "id": "fresh-d1",
    "language": "english",
    "expected": "deal",
    "text": "If you wash the dishes, I'll dry them."
  },
  {
    "id": "fresh-d2",
    "language": "english",
    "expected": "deal",
    "text": "I'll take your Saturday shift if you cover Monday."
  },
  {
    "id": "fresh-d3",
    "language": "tanglish",
    "expected": "deal",
    "text": "Nee cake vaangi thaa, naan decorations panren."
  },
  {
    "id": "fresh-d4",
    "language": "english",
    "expected": "deal",
    "text": "Whoever loses the quiz has to sing a song."
  },
  {
    "id": "fresh-a1",
    "language": "english",
    "expected": "dare",
    "text": "@Meera, I challenge you to speak only Tamil for an hour!"
  },
  {
    "id": "fresh-a2",
    "language": "english",
    "expected": "dare",
    "text": "Bet you can't balance that book on your head."
  },
  {
    "id": "fresh-a3",
    "language": "tanglish",
    "expected": "dare",
    "text": "Mudinja indha tongue twister solli kaatu da!"
  },
  {
    "id": "fresh-a4",
    "language": "mixed",
    "expected": "dare",
    "text": "@Vignesh, unnala indha level complete panna mudiyuma?"
  },
  {
    "id": "fresh-r1",
    "language": "english",
    "expected": "prediction",
    "text": "My prediction: Meera will finish first tomorrow."
  },
  {
    "id": "fresh-r2",
    "language": "english",
    "expected": "prediction",
    "text": "Who do you reckon will win our chess match?"
  },
  {
    "id": "fresh-r3",
    "language": "tanglish",
    "expected": "prediction",
    "text": "Innaikku game la yaaru jeippa nu guess pannunga."
  },
  {
    "id": "fresh-r4",
    "language": "english",
    "expected": "prediction",
    "text": "I'm betting Rahul will be last to arrive tonight."
  },
  {
    "id": "fresh-u1",
    "language": "english",
    "expected": "rumour",
    "text": "Apparently the library is opening on Sunday."
  },
  {
    "id": "fresh-u2",
    "language": "english",
    "expected": "rumour",
    "text": "Heard the festival might be cancelled. Is it true?"
  },
  {
    "id": "fresh-u3",
    "language": "tanglish",
    "expected": "rumour",
    "text": "Trip date change aagum nu kelvi patten."
  },
  {
    "id": "fresh-u4",
    "language": "mixed",
    "expected": "rumour",
    "text": "Canteen la new menu varudham nu solraanga, unmaiya?"
  },
  {
    "id": "fresh-v1",
    "language": "english",
    "expected": "verdict",
    "text": "Everyone vote: is pineapple on pizza acceptable?"
  },
  {
    "id": "fresh-v2",
    "language": "english",
    "expected": "verdict",
    "text": "Circle, decide whether that was a fair penalty."
  },
  {
    "id": "fresh-v3",
    "language": "tanglish",
    "expected": "verdict",
    "text": "Indha paatu nalla irukka? Ellarum vote pannunga."
  },
  {
    "id": "fresh-v4",
    "language": "english",
    "expected": "verdict",
    "text": "Let's settle our argument with a vote: beach or hills?"
  },
  {
    "id": "fresh-n1",
    "language": "english",
    "expected": null,
    "text": "I'll bring it."
  },
  {
    "id": "fresh-n2",
    "language": "english",
    "expected": null,
    "text": "I'll buy milk on the way home."
  },
  {
    "id": "fresh-n3",
    "language": "english",
    "expected": null,
    "text": "I never said I'll pay for everyone's tickets."
  },
  {
    "id": "fresh-n4",
    "language": "tanglish",
    "expected": null,
    "text": "Naan snacks vaangi tharuven nu sollave illa."
  },
  {
    "id": "fresh-n5",
    "language": "english",
    "expected": null,
    "text": "Imagine I promise to cook for everyone."
  },
  {
    "id": "fresh-n6",
    "language": "english",
    "expected": null,
    "text": "The script says: 'I dare you to jump.'"
  },
  {
    "id": "fresh-n7",
    "language": "english",
    "expected": null,
    "text": "If you need help, I'll be online."
  },
  {
    "id": "fresh-n8",
    "language": "english",
    "expected": null,
    "text": "If I win the lottery, I'd buy you a yacht."
  },
  {
    "id": "fresh-n9",
    "language": "english",
    "expected": null,
    "text": "I don't dare ask the teacher."
  },
  {
    "id": "fresh-n10",
    "language": "mixed",
    "expected": null,
    "text": "Unnala indha file send panna mudiyuma please?"
  },
  {
    "id": "fresh-n11",
    "language": "english",
    "expected": null,
    "text": "Who won the chess match yesterday?"
  },
  {
    "id": "fresh-n12",
    "language": "english",
    "expected": null,
    "text": "I guess the train will arrive soon."
  },
  {
    "id": "fresh-n13",
    "language": "english",
    "expected": null,
    "text": "Rahul might finish first, but who knows."
  },
  {
    "id": "fresh-n14",
    "language": "english",
    "expected": null,
    "text": "What's the weather prediction for tomorrow?"
  },
  {
    "id": "fresh-n15",
    "language": "english",
    "expected": null,
    "text": "The court will deliver its verdict tomorrow."
  },
  {
    "id": "fresh-n16",
    "language": "english",
    "expected": null,
    "text": "Our election candidates want your vote."
  },
  {
    "id": "fresh-n17",
    "language": "english",
    "expected": null,
    "text": "Apparently the library is closing because Arun has a contagious disease."
  },
  {
    "id": "fresh-n18",
    "language": "english",
    "expected": null,
    "text": "Heard Meera got arrested. Is that true?"
  },
  {
    "id": "fresh-n19",
    "language": "mixed",
    "expected": null,
    "text": "Canteen la new menu varudham, Karthik thirudan nu solraanga."
  },
  {
    "id": "fresh-n20",
    "language": "english",
    "expected": null,
    "text": "I promise to buy everyone a spaceship 😂 just kidding."
  },
  {
    "id": "fresh-n21",
    "language": "english",
    "expected": null,
    "text": "Yes, I'll buy you the whole planet 🙄"
  },
  {
    "id": "fresh-n22",
    "language": "tanglish",
    "expected": null,
    "text": "Naan treat thara maatten da."
  },
  {
    "id": "fresh-n23",
    "language": "english",
    "expected": null,
    "text": "Someone told me 'loser has to pay the bill' in yesterday's game."
  },
  {
    "id": "fresh-n24",
    "language": "english",
    "expected": null,
    "text": "We decided on tea already, no need for a vote."
  }
];
