/**
 * The investor walkthrough is deliberately self-contained.  It supplies
 * curated content and browser-local progress only; it must never be used as
 * a source of activity, votes, messages, or uploads for a real Circle.
 */

export const INVESTOR_SCENARIO_ID = "goa-promise-v1";
export const INVESTOR_SCENARIO_STORAGE_KEY = "dare:investor-scenario:goa-promise-v1";

export type InvestorGuideStepId =
  | "intro"
  | "feed-story"
  | "feed-react"
  | "promise-vote"
  | "activity-dare"
  | "later-outcome"
  | "circle-context"
  | "summary";

export type InvestorGuideDestination =
  | "intro"
  | "feed"
  | "play"
  | "activity"
  | "outcome"
  | "circle"
  | "summary";

export type InvestorGuideAction =
  | "continue"
  | "open-story"
  | "close-story"
  | "react"
  | "open-promise"
  | "vote"
  | "open-activity"
  | "complete-dare"
  | "pass-dare"
  | "open-outcome"
  | "open-circle"
  | "open-chat"
  | "finish";

export type InvestorGuideStep = {
  id: InvestorGuideStepId;
  destination: InvestorGuideDestination;
  title: string;
  instruction: string;
  target: string;
  expectedAction: InvestorGuideAction;
  fallbackAction?: InvestorGuideAction;
};

export const INVESTOR_GUIDE_STEPS: readonly InvestorGuideStep[] = [
  {
    id: "intro",
    destination: "intro",
    title: "One group. One plan.",
    instruction: "Meet the friends planning Goa. These are curated examples for this walkthrough.",
    target: "investor-guide-intro",
    expectedAction: "continue",
  },
  {
    id: "feed-story",
    destination: "feed",
    title: "Start with the moment.",
    instruction: "Open Maya's Story, then come back to the Goa post.",
    target: "investor-guide-goa-story",
    expectedAction: "close-story",
    fallbackAction: "continue",
  },
  {
    id: "feed-react",
    destination: "feed",
    title: "Say more than one like.",
    instruction: "Tap the heart a few times to react to Maya's post.",
    target: "investor-guide-goa-reaction",
    expectedAction: "react",
    fallbackAction: "continue",
  },
  {
    id: "promise-vote",
    destination: "play",
    title: "Turn the joke into a choice.",
    instruction: "Take a side on Mira's promise and open the source if you want the context.",
    target: "investor-guide-goa-promise",
    expectedAction: "vote",
    fallbackAction: "continue",
  },
  {
    id: "activity-dare",
    destination: "activity",
    title: "The next move is clear.",
    instruction: "Respond to Rohan's Dare with prepared proof, or pass. Both choices move the story forward.",
    target: "investor-guide-goa-dare",
    expectedAction: "complete-dare",
    fallbackAction: "pass-dare",
  },
  {
    id: "later-outcome",
    destination: "outcome",
    title: "Come back for what happened.",
    instruction: "Preview the prepared later outcome from the same group.",
    target: "investor-guide-goa-outcome",
    expectedAction: "open-outcome",
    fallbackAction: "continue",
  },
  {
    id: "circle-context",
    destination: "circle",
    title: "It belongs to the group.",
    instruction: "Open the Goa chat excerpt to see where the plan began.",
    target: "investor-guide-goa-chat",
    expectedAction: "open-chat",
    fallbackAction: "continue",
  },
  {
    id: "summary",
    destination: "summary",
    title: "A group chat with a plot.",
    instruction: "Explore more, replay this example, or return to DARE.",
    target: "investor-guide-summary",
    expectedAction: "finish",
  },
] as const;

export type InvestorScenarioPerson = {
  id: "maya" | "mira" | "rohan" | "you";
  name: string;
  role: string;
  avatar: string;
};

export const INVESTOR_SCENARIO_CAST: readonly InvestorScenarioPerson[] = [
  { id: "maya", name: "Maya", role: "sets up the plan", avatar: "/images/highlights/maya-rooftop.webp" },
  { id: "mira", name: "Mira", role: "promises to book", avatar: "/images/highlights/priya-rooftop.webp" },
  { id: "rohan", name: "Rohan", role: "keeps the group moving", avatar: "/images/highlights/arjun-rooftop.webp" },
  { id: "you", name: "You", role: "take part in the story", avatar: "" },
] as const;

export const INVESTOR_SCENARIO_CONTENT = {
  disclosure: "Curated example · Your actions stay inside this walkthrough.",
  feed: {
    authorId: "maya" as const,
    caption: "Mira says she'll book Goa tonight.",
    image: "/images/events/rooftop.jpg",
    story: "Goa planning starts with one very confident message.",
  },
  promise: {
    authorId: "mira" as const,
    statement: "I will finally book our Goa tickets tonight.",
    sourceLabel: "Maya's original post",
    choices: { keep: "WILL KEEP", break: "WILL BREAK" },
  },
  dare: {
    authorId: "rohan" as const,
    prompt: "Show your most unnecessary Goa packing essential.",
    preparedProofImage: "/images/circle/night-friends.webp",
  },
  outcome: {
    label: "Prepared outcome · example",
    title: "Mira booked the tickets.",
    copy: "The group got a plan, a prediction, and another story to react to.",
    image: "/images/events/after-night.jpg",
  },
  chat: [
    { authorId: "maya" as const, text: "Mira said she would book Goa tonight." },
    { authorId: "mira" as const, text: "I meant it this time." },
    { authorId: "rohan" as const, text: "Receipts at 9 PM." },
  ],
} as const;

export type InvestorPromiseVote = "keep" | "break";
export type InvestorDareStatus = "pending" | "completed" | "passed";

export type InvestorScenarioRun = {
  scenarioId: typeof INVESTOR_SCENARIO_ID;
  currentStepId: InvestorGuideStepId;
  completedStepIds: InvestorGuideStepId[];
  reactionCount: number;
  promiseVote?: InvestorPromiseVote;
  dareStatus: InvestorDareStatus;
  outcomeOpened: boolean;
  chatOpened: boolean;
  startedAt: string;
  updatedAt: string;
};

function timestamp() {
  return new Date().toISOString();
}

export function createInvestorScenarioRun(): InvestorScenarioRun {
  const now = timestamp();
  return {
    scenarioId: INVESTOR_SCENARIO_ID,
    currentStepId: "intro",
    completedStepIds: [],
    reactionCount: 0,
    dareStatus: "pending",
    outcomeOpened: false,
    chatOpened: false,
    startedAt: now,
    updatedAt: now,
  };
}

export function getInvestorGuideStep(stepId: InvestorGuideStepId) {
  return INVESTOR_GUIDE_STEPS.find((step) => step.id === stepId);
}

export function advanceInvestorScenarioRun(
  run: InvestorScenarioRun,
  action: InvestorGuideAction,
): InvestorScenarioRun {
  const step = getInvestorGuideStep(run.currentStepId);
  if (!step || (action !== step.expectedAction && action !== step.fallbackAction)) return run;

  const currentIndex = INVESTOR_GUIDE_STEPS.findIndex((item) => item.id === step.id);
  const nextStep = INVESTOR_GUIDE_STEPS[currentIndex + 1];
  const completedStepIds = run.completedStepIds.includes(step.id)
    ? run.completedStepIds
    : [...run.completedStepIds, step.id];
  return {
    ...run,
    completedStepIds,
    currentStepId: nextStep?.id ?? "summary",
    updatedAt: timestamp(),
  };
}

export function recordInvestorReaction(run: InvestorScenarioRun): InvestorScenarioRun {
  return { ...run, reactionCount: run.reactionCount + 1, updatedAt: timestamp() };
}

export function recordInvestorPromiseVote(
  run: InvestorScenarioRun,
  vote: InvestorPromiseVote,
): InvestorScenarioRun {
  return { ...run, promiseVote: vote, updatedAt: timestamp() };
}

export function recordInvestorDareStatus(
  run: InvestorScenarioRun,
  dareStatus: Exclude<InvestorDareStatus, "pending">,
): InvestorScenarioRun {
  return { ...run, dareStatus, updatedAt: timestamp() };
}

export function readInvestorScenarioRun(): InvestorScenarioRun | null {
  if (typeof window === "undefined") return null;
  try {
    const value: unknown = JSON.parse(window.sessionStorage.getItem(INVESTOR_SCENARIO_STORAGE_KEY) || "null");
    if (!isInvestorScenarioRun(value)) return null;
    return value;
  } catch {
    return null;
  }
}

export function saveInvestorScenarioRun(run: InvestorScenarioRun): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(INVESTOR_SCENARIO_STORAGE_KEY, JSON.stringify(run));
}

export function clearInvestorScenarioRun(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(INVESTOR_SCENARIO_STORAGE_KEY);
}

function isInvestorScenarioRun(value: unknown): value is InvestorScenarioRun {
  if (!value || typeof value !== "object") return false;
  const run = value as Partial<InvestorScenarioRun>;
  return run.scenarioId === INVESTOR_SCENARIO_ID
    && typeof run.currentStepId === "string"
    && Array.isArray(run.completedStepIds)
    && typeof run.reactionCount === "number"
    && (run.dareStatus === "pending" || run.dareStatus === "completed" || run.dareStatus === "passed")
    && typeof run.startedAt === "string"
    && typeof run.updatedAt === "string";
}
