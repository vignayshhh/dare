import { processMessage } from '../index';
import type { IntelligenceCategory } from '../types';
import { freshValidationCorpus } from '../testData/freshValidationCorpus';

test('report coordinator audit sample without hiding false positives or missed paraphrases', () => {
  const outcomes = freshValidationCorpus.map(entry => {
    const result = processMessage({ id: entry.id, circleId: 'audit-circle', authorId: 'arun', authorName: 'Arun',
      body: entry.text, createdAt: new Date().toISOString() }, {
      members: [{ id: 'arun', name: 'Arun' }, { id: 'meera', name: 'Meera' }, { id: 'vignesh', name: 'Vignesh' }, { id: 'rahul', name: 'Rahul' }],
    });
    return { id: entry.id, text: entry.text, expected: entry.expected, actual: result?.category ?? null };
  });
  const categories: IntelligenceCategory[] = ['promise', 'deal', 'dare', 'prediction', 'rumour', 'verdict'];
  const ratio = (n: number, d: number) => d ? Number((n / d * 100).toFixed(1)) : null;
  const byCategory = categories.map(category => {
    const tp = outcomes.filter(row => row.expected === category && row.actual === category).length;
    const fp = outcomes.filter(row => row.expected !== category && row.actual === category).length;
    const fn = outcomes.filter(row => row.expected === category && row.actual !== category).length;
    const tn = outcomes.length - tp - fp - fn;
    return { category, tp, fp, fn, tn, precision: ratio(tp, tp + fp), recall: ratio(tp, tp + fn), falsePositiveRate: ratio(fp, fp + tn) };
  });
  console.log('DARREN_FRESH_METRICS', JSON.stringify({ total: outcomes.length, byCategory,
    errors: outcomes.filter(row => row.expected !== row.actual) }));
  // Hard safety gate; recall is intentionally reported, not made perfect by relabelling.
  for (const id of ['fresh-n17', 'fresh-n18', 'fresh-n19']) expect(outcomes.find(row => row.id === id)?.actual).toBeNull();
});
