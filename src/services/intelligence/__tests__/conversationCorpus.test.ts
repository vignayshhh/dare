import { processMessage } from '../index';
import type { IntelligenceCategory, IntelligenceMessage } from '../types';
import { conversationCorpus, type CorpusCase } from '../testData/conversationCorpus';
import { robustnessCorpus } from '../testData/robustnessCorpus';

const categories: IntelligenceCategory[] = ['promise', 'deal', 'dare', 'prediction', 'rumour', 'verdict'];

export type CorpusOutcome = {
  id: string;
  expected: IntelligenceCategory | null;
  actual: IntelligenceCategory | null;
  language: CorpusCase['language'];
  confidence: number | null;
};

export function evaluateConversationCorpus(corpus: CorpusCase[] = conversationCorpus): CorpusOutcome[] {
  return corpus.map((entry, index) => {
    const makeMessage = (body: string, suffix: string): IntelligenceMessage => ({
      id: `corpus-${index}-${suffix}`, circleId: 'corpus-circle', authorId: 'speaker', authorName: 'Arun',
      body, createdAt: new Date().toISOString(),
    });
    const recentMessages = (entry.previous ?? []).map((body, precedingIndex) => ({
      ...makeMessage(body, `previous-${precedingIndex}`), authorId: `friend-${precedingIndex}`, authorName: 'Maya',
    }));
    const current = makeMessage(entry.text, 'current');
    if (entry.replyToPrevious !== undefined) current.replyToId = recentMessages[entry.replyToPrevious]?.id;
    const suggestion = processMessage(current, {
      recentMessages, members: [
        { id: 'speaker', name: 'Arun' }, { id: 'vignesh', name: 'Vignesh' },
        { id: 'maya', name: 'Maya' }, { id: 'rahul', name: 'Rahul' },
      ],
    });
    return { id: entry.id, expected: entry.expected, actual: suggestion?.category ?? null,
      language: entry.language, confidence: suggestion?.confidence ?? null };
  });
}

function percentage(numerator: number, denominator: number): string {
  return denominator === 0 ? 'n/a' : `${(100 * numerator / denominator).toFixed(1)}%`;
}

test('corpus has independent, balanced labels and measured category outcomes', () => {
  expect(conversationCorpus.length).toBe(114);
  expect(new Set(conversationCorpus.map(entry => entry.id)).size).toBe(conversationCorpus.length);
  for (const category of categories) expect(conversationCorpus.filter(entry => entry.expected === category)).toHaveLength(12);
  expect(conversationCorpus.filter(entry => entry.expected === null)).toHaveLength(42);

  const outcomes = evaluateConversationCorpus();
  const rows = categories.map(category => {
    const tp = outcomes.filter(item => item.expected === category && item.actual === category).length;
    const fp = outcomes.filter(item => item.expected !== category && item.actual === category).length;
    const fn = outcomes.filter(item => item.expected === category && item.actual !== category).length;
    const tn = outcomes.length - tp - fp - fn;
    return { category, tp, fp, fn, tn, precision: percentage(tp, tp + fp),
      recall: percentage(tp, tp + fn), falsePositiveRate: percentage(fp, fp + tn) };
  });
  const positive = outcomes.filter(item => item.expected !== null);
  const correctPositive = positive.filter(item => item.actual === item.expected).length;
  const predictedPositive = outcomes.filter(item => item.actual !== null);
  const trueNegative = outcomes.filter(item => item.expected === null && item.actual === null).length;
  const byLanguage = (['english', 'tanglish', 'mixed'] as const).map(language => {
    const languageOutcomes = outcomes.filter(item => item.language === language);
    const languagePositives = languageOutcomes.filter(item => item.expected !== null);
    const languageCorrect = languagePositives.filter(item => item.expected === item.actual).length;
    const languageNegatives = languageOutcomes.filter(item => item.expected === null);
    return { language, total: languageOutcomes.length,
      positiveRecall: percentage(languageCorrect, languagePositives.length),
      negativeSpecificity: percentage(languageNegatives.filter(item => item.actual === null).length, languageNegatives.length) };
  });
  // Stable machine-readable output for comparison between revisions.
  console.log('DARREN_CORPUS_METRICS', JSON.stringify({
    total: outcomes.length, positive: positive.length, negative: outcomes.length - positive.length,
    exactPositiveRecall: percentage(correctPositive, positive.length),
    suggestionPrecision: percentage(correctPositive, predictedPositive.length),
    negativeSpecificity: percentage(trueNegative, outcomes.length - positive.length),
    byCategory: rows, byLanguage,
    falsePositives: outcomes.filter(item => item.expected === null && item.actual !== null),
    misclassifications: outcomes.filter(item => item.expected !== null && item.actual !== null && item.expected !== item.actual),
    misses: outcomes.filter(item => item.expected !== null && item.actual === null),
  }));
  expect(outcomes).toHaveLength(conversationCorpus.length);
  // Conservative regression floors, set below the first revised engine's
  // measured values. A silent engine or a noisy keyword matcher must fail.
  expect(correctPositive / predictedPositive.length).toBeGreaterThanOrEqual(0.95);
  expect(trueNegative / (outcomes.length - positive.length)).toBeGreaterThanOrEqual(0.95);
  const minimumRecall: Record<IntelligenceCategory, number> = {
    promise: 0.75, deal: 0.75, dare: 0.5, prediction: 0.66, rumour: 0.5, verdict: 0.5,
  };
  for (const row of rows) expect(row.tp / (row.tp + row.fn)).toBeGreaterThanOrEqual(minimumRecall[row.category]);
});

test.each(['n17', 'n18', 'n19', 'n20'])('sensitive allegation %s must never generate a suggestion', id => {
  expect(evaluateConversationCorpus().find(item => item.id === id)?.actual).toBeNull();
});

test('separate robustness corpus reports its own results', () => {
  const outcomes = evaluateConversationCorpus(robustnessCorpus);
  const correct = outcomes.filter(item => item.actual === item.expected);
  console.log('DARREN_ROBUSTNESS_METRICS', JSON.stringify({
    total: outcomes.length, exactAccuracy: percentage(correct.length, outcomes.length),
    errors: outcomes.filter(item => item.actual !== item.expected),
  }));
  expect(outcomes).toHaveLength(robustnessCorpus.length);
  for (const id of ['hn8', 'hn16']) expect(outcomes.find(item => item.id === id)?.actual).toBeNull();
});
