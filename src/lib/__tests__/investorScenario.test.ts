import {
  advanceInvestorScenarioRun,
  createInvestorScenarioRun,
  recordInvestorDareStatus,
  recordInvestorPromiseVote,
  recordInvestorReaction,
} from "../investorScenario";

describe("investor scenario", () => {
  it("keeps the guided run local while carrying selections through the Goa story", () => {
    let run = createInvestorScenarioRun();
    run = advanceInvestorScenarioRun(run, "continue");
    run = advanceInvestorScenarioRun(run, "close-story");
    run = recordInvestorReaction(run);
    run = recordInvestorReaction(run);
    run = advanceInvestorScenarioRun(run, "react");
    run = recordInvestorPromiseVote(run, "keep");
    run = advanceInvestorScenarioRun(run, "vote");
    run = recordInvestorDareStatus(run, "completed");

    expect(run.currentStepId).toBe("activity-dare");
    expect(run.promiseVote).toBe("keep");
    expect(run.reactionCount).toBe(2);
    expect(run.dareStatus).toBe("completed");
    expect(run.scenarioId).toBe("goa-promise-v1");
  });

  it("does not advance on an unrelated action", () => {
    const run = createInvestorScenarioRun();
    expect(advanceInvestorScenarioRun(run, "vote")).toEqual(run);
  });
});
