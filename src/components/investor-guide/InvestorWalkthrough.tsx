"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Copy, Heart, House, MessageCircle, Play, Plus, Ticket, UsersRound, X } from "lucide-react";
import {
  INVESTOR_GUIDE_STEPS,
  INVESTOR_SCENARIO_CAST,
  INVESTOR_SCENARIO_CONTENT,
  advanceInvestorScenarioRun,
  clearInvestorScenarioRun,
  createInvestorScenarioRun,
  getInvestorGuideStep,
  readInvestorScenarioRun,
  recordInvestorDareStatus,
  recordInvestorPromiseVote,
  recordInvestorReaction,
  saveInvestorScenarioRun,
  type InvestorGuideAction,
  type InvestorScenarioRun,
} from "@/lib/investorScenario";
import { InvestorGuideOverlay } from "./InvestorGuide";
import styles from "./InvestorWalkthrough.module.css";

type View = "intro" | "feed" | "promise" | "activity" | "outcome" | "circle" | "summary";

const avatarFor = (id: "maya" | "mira" | "rohan" | "you") =>
  INVESTOR_SCENARIO_CAST.find((person) => person.id === id)?.avatar ?? "";

export function InvestorWalkthrough({ onExit }: { onExit: () => void }) {
  const [run, setRun] = useState<InvestorScenarioRun>(() => readInvestorScenarioRun() ?? createInvestorScenarioRun());
  const [view, setView] = useState<View>(() => {
    const existing = readInvestorScenarioRun();
    return existing?.currentStepId === "intro" ? "intro" : "feed";
  });
  const [storyOpen, setStoryOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => { saveInvestorScenarioRun(run); }, [run]);

  const step = getInvestorGuideStep(run.currentStepId);
  const stepNumber = Math.max(1, INVESTOR_GUIDE_STEPS.findIndex((item) => item.id === run.currentStepId) + 1);
  const guideStep = useMemo(() => step ? ({
    id: step.id,
    target: step.target,
    eyebrow: "Investor walkthrough",
    title: step.title,
    body: step.instruction,
    placement: step.id === "feed-story" || step.id === "feed-react" ? "bottom" as const : "auto" as const,
    allowBack: stepNumber > 1,
  }) : null, [step, stepNumber]);

  const advance = (action: InvestorGuideAction) => {
    setRun((current) => advanceInvestorScenarioRun(current, action));
    const next = advanceInvestorScenarioRun(run, action).currentStepId;
    setView(next === "promise-vote" ? "promise" : next === "activity-dare" ? "activity" : next === "later-outcome" ? "outcome" : next === "circle-context" ? "circle" : next === "summary" ? "summary" : next === "intro" ? "intro" : "feed");
  };

  const restart = () => { clearInvestorScenarioRun(); setRun(createInvestorScenarioRun()); setView("intro"); setStoryOpen(false); setChatOpen(false); setPaused(false); };
  const goBack = () => {
    const index = Math.max(0, stepNumber - 2);
    const previous = INVESTOR_GUIDE_STEPS[index];
    setRun((current) => ({ ...current, currentStepId: previous.id, completedStepIds: current.completedStepIds.filter((id) => id !== previous.id) }));
    setView(previous.destination === "play" ? "promise" : previous.destination === "activity" ? "activity" : previous.destination === "outcome" ? "outcome" : previous.destination === "circle" ? "circle" : previous.destination === "summary" ? "summary" : previous.destination === "intro" ? "intro" : "feed");
  };
  const exit = () => { clearInvestorScenarioRun(); onExit(); };

  const react = () => {
    setRun((current) => recordInvestorReaction(current));
    if (run.reactionCount >= 1) advance("react");
  };
  const vote = (vote: "keep" | "break") => {
    setRun((current) => recordInvestorPromiseVote(current, vote));
    advance("vote");
  };
  const respond = (status: "completed" | "passed") => {
    setRun((current) => recordInvestorDareStatus(current, status));
    advance(status === "completed" ? "complete-dare" : "pass-dare");
  };

  return (
    <main className={`${styles.screen} app-viewport safe-area-top safe-area-bottom`} aria-label="Investor walkthrough">
      <header className={styles.header}>
        <button type="button" onClick={exit} aria-label="Exit investor walkthrough"><X size={20} /></button>
        <strong>dare</strong>
        <span>guided example</span>
      </header>
      {paused && <button className={styles.resume} type="button" onClick={() => setPaused(false)}>Resume walkthrough</button>}

      {view === "intro" && <section className={styles.intro} data-investor-target="investor-guide-intro">
        <span className={styles.kicker}>A guided investor experience</span>
        <h1>Your group chat,<br /><em>with a plot.</em></h1>
        <p>{INVESTOR_SCENARIO_CONTENT.disclosure}</p>
        <button className={styles.primary} type="button" onClick={() => advance("continue")}>Meet the group <Play size={16} /></button>
      </section>}

      {view === "feed" && <section className={styles.feed}>
        <div className={styles.feedTop}><strong>dare</strong><div><span>♜</span><span>♡</span></div></div>
        <div className={styles.stories} data-investor-target="investor-guide-goa-story">
          <button type="button" onClick={() => setStoryOpen(true)}><img src={avatarFor("maya")} alt="Maya" /><span>Maya</span></button>
          <div className={styles.storyStub}>Mira</div><div className={styles.storyStub}>Rohan</div>
        </div>
        <div className={styles.feedTabs}><b>Moments</b><span>Dares</span></div>
        <article className={styles.post}>
          <div className={styles.author}><img src={avatarFor("maya")} alt="" /><div><b>Maya</b><small>Sample moment · tonight</small></div></div>
          <img className={styles.photo} src={INVESTOR_SCENARIO_CONTENT.feed.image} alt="Friends together on a rooftop" />
          <p>{INVESTOR_SCENARIO_CONTENT.feed.caption}</p>
          <div className={styles.postActions}>
            <button type="button" data-investor-target="investor-guide-goa-reaction" onClick={react} aria-label="React to Maya's Goa post"><Heart size={21} fill={run.reactionCount ? "currentColor" : "none"} /> {17 + run.reactionCount}×</button>
            <span><MessageCircle size={19} /> 4</span>
          </div>
          {run.currentStepId === "promise-vote" && <button className={styles.connection} type="button" onClick={() => setView("promise")}> <span>FROM THIS MOMENT</span> Will Mira keep her promise? <b>Take a side →</b></button>}
        </article>
        {storyOpen && <div className={styles.storyModal} role="dialog" aria-label="Maya's sample Story"><img src={INVESTOR_SCENARIO_CONTENT.feed.image} alt="Friends preparing a trip" /><p>{INVESTOR_SCENARIO_CONTENT.feed.story}</p><button type="button" onClick={() => { setStoryOpen(false); advance("close-story"); }}>Back to Maya's post</button></div>}
      </section>}

      {view === "promise" && <section className={styles.play}>
        <p className={styles.pageTitle}>what your friends think</p>
        <article className={styles.promise} data-investor-target="investor-guide-goa-promise">
          <div className={styles.author}><img src={avatarFor("mira")} alt="" /><div><b>Mira · preview</b><small>made a Promise</small></div></div>
          <span className={styles.promiseLabel}>PROMISE · SAMPLE VOTES</span>
          <h1>{INVESTOR_SCENARIO_CONTENT.promise.statement}</h1>
          <button className={styles.source} type="button" onClick={() => setView("feed")}>Maya’s original post <ArrowLeft size={15} /></button>
          <div className={styles.tug}><span>WILL KEEP</span><i /><span>WILL BREAK</span></div>
          <div className={styles.voteRow}><button type="button" onClick={() => vote("keep")}>{INVESTOR_SCENARIO_CONTENT.promise.choices.keep}</button><button type="button" onClick={() => vote("break")}>{INVESTOR_SCENARIO_CONTENT.promise.choices.break}</button></div>
        </article>
      </section>}

      {view === "activity" && <section className={styles.activity}>
        <div className={styles.activityHead}><ArrowLeft size={20} /><h1>Activity</h1></div><div className={styles.tabs}><b>Play</b><span>Received</span></div>
        <p className={styles.sectionLabel}>NEEDS YOU</p>
        <article className={styles.task} data-investor-target="investor-guide-goa-dare"><img src={avatarFor("rohan")} alt="" /><div><small>DARE · Rohan</small><h2>{INVESTOR_SCENARIO_CONTENT.dare.prompt}</h2><p>Preview only · nothing will be sent.</p></div></article>
        <div className={styles.taskActions}><button className={styles.primary} type="button" onClick={() => respond("completed")}>Use prepared proof <Check size={16} /></button><button type="button" onClick={() => respond("passed")}>Pass</button></div>
      </section>}

      {view === "outcome" && <section className={styles.outcome} data-investor-target="investor-guide-goa-outcome"><span className={styles.kicker}>{INVESTOR_SCENARIO_CONTENT.outcome.label}</span><img src={INVESTOR_SCENARIO_CONTENT.outcome.image} alt="Friends celebrating together" /><h1>{INVESTOR_SCENARIO_CONTENT.outcome.title}</h1><p>{INVESTOR_SCENARIO_CONTENT.outcome.copy}</p><button className={styles.primary} type="button" onClick={() => advance("open-outcome")}>See it in the Circle</button></section>}

      {view === "circle" && <section className={styles.circle}><div className={styles.activityHead}><ArrowLeft size={20} /><h1>our circle</h1></div><p className={styles.circleIntro}>Goa, one promise, and a group that remembers.</p><button className={styles.chatCard} data-investor-target="investor-guide-goa-chat" type="button" onClick={() => { setChatOpen(true); advance("open-chat"); }}><MessageCircle size={20} /><span>Goa planning</span><b>Open chat →</b></button>{chatOpen && <div className={styles.chat}><p className={styles.sectionLabel}>GOA PLANNING · CURATED EXCERPT</p>{INVESTOR_SCENARIO_CONTENT.chat.map((message) => <p key={message.authorId}><b>{INVESTOR_SCENARIO_CAST.find((person) => person.id === message.authorId)?.name}</b> {message.text}</p>)}</div>}</section>}

      {view === "summary" && <section className={styles.summary} data-investor-target="investor-guide-summary"><Ticket size={30} /><h1>One moment became<br /><em>a shared story.</em></h1><p>DARE gives a group context, a move to make, and an outcome worth returning for.</p><button className={styles.primary} type="button" onClick={restart}>Replay example</button><button className={styles.textButton} type="button" onClick={exit}>Explore the actual app</button></section>}

      {view !== "intro" && view !== "summary" && <nav className={styles.bottomNav} aria-label="Investor walkthrough navigation">
        <button type="button" aria-label="Feed" aria-current={view === "feed" ? "page" : undefined}><House size={24} fill={view === "feed" ? "currentColor" : "none"} /></button>
        <button type="button" aria-label="Play" aria-current={view === "promise" ? "page" : undefined}><Copy size={24} /></button>
        <button type="button" aria-label="Create" disabled><span><Plus size={24} /></span></button>
        <button type="button" aria-label="Chats" disabled><MessageCircle size={24} /></button>
        <button type="button" aria-label="Circle" aria-current={view === "circle" ? "page" : undefined}><UsersRound size={24} /></button>
      </nav>}

      {view !== "intro" && view !== "summary" && <InvestorGuideOverlay active={!storyOpen && !paused} step={guideStep ? { ...guideStep, continueLabel: run.currentStepId === "activity-dare" ? "Pass and continue" : "Continue" } : null} stepNumber={stepNumber} stepCount={INVESTOR_GUIDE_STEPS.length} onBack={goBack} onContinue={() => advance(run.currentStepId === "activity-dare" ? "pass-dare" : "continue")} onPause={() => setPaused(true)} onExit={exit} />}
    </main>
  );
}
