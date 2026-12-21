# Darren conversation corpus measurements

These are agent-authored, manually specified product labels, not sampled real chats or native-speaker-validated judgments. They measure regression behavior on this fixed set, not real-world accuracy. The separate robustness corpus was also used during refinement and is not an untouched holdout.

## Latest verified revision

Across the four development-visible sets (114 main + 50 robustness + 48 first audit + 48 second audit), **260/260 labels match**. The 150 positive labels are detected and all 110 negative labels remain silent. All four sets were used during refinement. In particular, the second fresh sample initially detected only 12/24 positives before refinement; its original measurements remain below. These tuned figures are regression results, not field accuracy.

| Category | TP | FP | FN | TN | Precision | Recall | FPR |
|---|---:|---:|---:|---:|---:|---:|---:|
| Promise | 25 | 0 | 0 | 235 | 100.0% | 100.0% | 0.0% |
| Deal | 25 | 0 | 0 | 235 | 100.0% | 100.0% | 0.0% |
| Dare | 26 | 0 | 0 | 234 | 100.0% | 100.0% | 0.0% |
| Prediction | 25 | 0 | 0 | 235 | 100.0% | 100.0% | 0.0% |
| Rumour | 24 | 0 | 0 | 236 | 100.0% | 100.0% | 0.0% |
| Verdict | 25 | 0 | 0 | 235 | 100.0% | 100.0% | 0.0% |

Robustness case `hp4` now passes through a generalized object-before-explicit-speaker Tanglish giving construction, together with past, denied, reported, routine and question counterexamples. No existing corpus label was removed or changed.

The separately authored, sealed fixed-label evaluation is reported independently in [the holdout report](../holdout/REPORT.md): 47.8% positive recall, 93.5% suggestion precision and 98.9% negative specificity on 180 cases. Its lower recall is the credible generalization signal. It was not reviewed by fluent speakers and is not a production sample.

Validation: 123/123 focused tests pass across 15 suites, TypeScript passes, and repository ESLint with `--quiet` passes. The full Jest run has 210 passing and 6 failing tests (45 passing suites, 1 failing suite); all six failures remain in the unrelated `CircleEventCreation.test.tsx`. The production build compiles but then fails an unrelated existing type error at `ChatListScreen.tsx:792` (`unknown[]` is not assignable to `DayPreviewFriend[]`). These unrelated failures were not modified. Database migration and concurrent claims have not been exercised against a live Supabase instance.

Reproduce metrics with:

```sh
npm test -- --runInBand src/services/intelligence/__tests__/conversationCorpus.test.ts --silent=false
```

The test prints machine-readable `DARREN_CORPUS_METRICS` and `DARREN_ROBUSTNESS_METRICS` JSON lines, including every false positive, category error, and missed positive.

## First measured refactor snapshot

This was measured after the engine rewrite began. It is **not** a pre-refactor baseline; the previous untracked engine source was replaced before this corpus could be run against it.

| Category | TP | FP | FN | Precision | Recall | FPR |
|---|---:|---:|---:|---:|---:|---:|
| Promise | 6 | 0 | 6 | 100.0% | 50.0% | 0.0% |
| Deal | 6 | 0 | 6 | 100.0% | 50.0% | 0.0% |
| Dare | 3 | 0 | 9 | 100.0% | 25.0% | 0.0% |
| Prediction | 3 | 1 | 9 | 75.0% | 25.0% | 1.0% |
| Rumour | 0 | 0 | 12 | n/a | 0.0% | 0.0% |
| Verdict | 4 | 0 | 8 | 100.0% | 33.3% | 0.0% |

On 114 cases (72 positives, 42 negatives), exact positive recall was 30.6%, suggestion precision 95.7%, and negative specificity 97.6%. The false positive was `n42`, an ordinary live-score request misread as a Prediction. The separate 40-case robustness corpus had 45.0% exact accuracy at this snapshot. A light laughing emoji on an explicit Dare also incorrectly suppressed it.

## Tuned revision before coordinator paraphrase audit

On the same fixed 114 cases (72 positives and 42 negatives), exact positive recall, suggestion precision, and negative specificity were each **100.0%**. These are measurements after the engine was repeatedly tuned using these examples. They are **not** estimates of real-world accuracy or a comparison with the missing pre-refactor baseline.

| Category | TP | FP | FN | Precision | Recall | FPR |
|---|---:|---:|---:|---:|---:|---:|
| Promise | 12 | 0 | 0 | 100.0% | 100.0% | 0.0% |
| Deal | 12 | 0 | 0 | 100.0% | 100.0% | 0.0% |
| Dare | 12 | 0 | 0 | 100.0% | 100.0% | 0.0% |
| Prediction | 12 | 0 | 0 | 100.0% | 100.0% | 0.0% |
| Rumour | 12 | 0 | 0 | 100.0% | 100.0% | 0.0% |
| Verdict | 12 | 0 | 0 | 100.0% | 100.0% | 0.0% |

There were no false positives, false negatives, or category confusions on this fixed corpus. The separate 50-case robustness corpus also measured **100.0%** exact accuracy, but it too was used during refinement and is **not an independent holdout**. Five additional adversarial examples combining a benign event/place update with sensitive allegations about named people, including one Tamil-script suffix, were all suppressed. They are outside the measured 114 and 50 cases.

The main corpus was frozen before the final measurements, but the rules were refined against its errors. The robustness corpus grew from 40 to 50 cases after the first refactor snapshot to include context-dependent examples, so its first-snapshot figure and final figure are not a same-set comparison. Fresh, independently sampled and native-speaker-reviewed Circle conversations are needed to estimate production precision and recall.

## First coordinator paraphrase audit (before further fixes)

A fresh 48-case agent-authored sample exposed substantial overfitting: only 1 of 24 positive paraphrases was detected, and 1 of 24 negative examples incorrectly produced a suggestion. Overall exact accuracy was 52.1%, positive recall 4.2%, suggestion precision 50.0%, and negative specificity 95.8%.

| Category | TP | FP | FN | Precision | Recall | FPR |
|---|---:|---:|---:|---:|---:|---:|
| Promise | 0 | 1 | 4 | 0.0% | 0.0% | 2.3% |
| Deal | 0 | 0 | 4 | n/a | 0.0% | 0.0% |
| Dare | 1 | 0 | 3 | 100.0% | 25.0% | 0.0% |
| Prediction | 0 | 0 | 4 | n/a | 0.0% | 0.0% |
| Rumour | 0 | 0 | 4 | n/a | 0.0% | 0.0% |
| Verdict | 0 | 0 | 4 | n/a | 0.0% | 0.0% |

The false positive was `audit-n6`: “Naan treat tharen nu sollala da.” (denial of having said the commitment). Only the explicit English Dare `audit-a1` was detected among positive examples. The remaining 23 positive IDs in `testData/auditValidationCorpus.ts` were false negatives. These findings prompted further grammatical generalization and scoped-negation fixes. Once shared for refinement, this audit became development evidence, not an untouched holdout. Original labels are preserved.

Reproduce the current revision against this sample with `npm test -- --runInBand src/services/intelligence/__tests__/auditValidation.test.ts --silent=false`; `DARREN_AUDIT_METRICS` lists each remaining error.

## Second fresh paraphrase sample: first measurement

After consolidation into 78 shared-template cues, a second coordinator-authored 48-case sample (`freshValidationCorpus.ts`) was evaluated before being shared with the implementation agent. It had 24 positive and 24 negative labels. Exact accuracy was 72.9% (35/48), positive recall 50.0% (12/24), suggestion precision 92.3% (12/13), and negative specificity 95.8% (23/24).

| Category | TP | FP | FN | Precision | Recall | FPR |
|---|---:|---:|---:|---:|---:|---:|
| Promise | 2 | 1 | 2 | 66.7% | 50.0% | 2.3% |
| Deal | 0 | 0 | 4 | n/a | 0.0% | 0.0% |
| Dare | 3 | 0 | 1 | 100.0% | 75.0% | 0.0% |
| Prediction | 3 | 0 | 1 | 100.0% | 75.0% | 0.0% |
| Rumour | 3 | 0 | 1 | 100.0% | 75.0% | 0.0% |
| Verdict | 1 | 0 | 3 | 100.0% | 25.0% | 0.0% |

False positive: `fresh-n2`, “I'll buy milk on the way home.” It is labeled routine intent, not a useful social commitment. Misses: `fresh-p1`, `fresh-p4`, all four `fresh-d*`, `fresh-a2`, `fresh-r4`, `fresh-u2`, `fresh-v1`, `fresh-v2`, `fresh-v4`. The source file preserves exact texts and labels. These errors prompted a further structural pass; this sample is now development evidence too. It is not a production benchmark, and its figures cannot be compared as an accuracy improvement against a different sample.

The observational audit tests deliberately print mistakes instead of requiring every positive to match. A passing Jest suite does **not** mean 100% detection accuracy. Run `npm test -- --runInBand src/services/intelligence/__tests__/freshValidation.test.ts --silent=false` for the current `DARREN_FRESH_METRICS` and exact remaining errors.
