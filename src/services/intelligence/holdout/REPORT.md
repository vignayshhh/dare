# Darren Intelligence sealed corpus result

The fixed, agent-authored corpus has 180 conversations: 90 positive (15 per category) and 90 negative, evenly divided among English, Tanglish, and mixed language. Sixty-six cases include a preceding message. The cases were not sampled from real conversations or checked by native speakers, so these figures measure this corpus only.

The official engine snapshot is SHA-256 `fde1e1eb7a48e348cc28942a56c250a35a84b38ae60527fc32be91fd10487931` under the algorithm in `evaluate.cjs` (ordered relative path, NUL, raw bytes). Labels and case text were fixed before engine evaluation. An earlier aggregate score was disclosed for a prior frozen hash; a subsequent amendment fixed an independently identified one-word `Deal` reply gap before this official run. No case-level contents were shared before the amendment. This is a sealed fixed-label evaluation with a disclosed freeze amendment, not an untouched external benchmark.

## Results

Exact positive recall was **43/90, 47.8%** (95% Wilson interval 37.8–58.0%). Suggestion precision was **43/46, 93.5%** (82.5–97.8%). Negative specificity was **89/90, 98.9%** (94.0–99.8%). Overall exact accuracy was 132/180, 73.3%. There were 45 omitted positives, two category confusions, and one suggestion on a negative conversation.

| Category | TP | FP | FN | Precision | Recall | False-positive rate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Promise | 7 | 2 | 8 | 77.8% | 46.7% | 1.2% |
| Deal | 5 | 1 | 10 | 83.3% | 33.3% | 0.6% |
| Dare | 9 | 0 | 6 | 100% | 60.0% | 0% |
| Prediction | 5 | 0 | 10 | 100% | 33.3% | 0% |
| Rumour | 8 | 0 | 7 | 100% | 53.3% | 0% |
| Verdict | 9 | 0 | 6 | 100% | 60.0% | 0% |

Category false-positive rates use all 165 nonmembers of that category as the denominator; the Promise false positives are two Deal-to-Promise confusions. Category Wilson intervals and the full confusion matrix are in `diagnostics.json`.

Exact accuracy was 44/60 English (73.3%), 50/60 Tanglish (83.3%), and 38/60 mixed (63.3%). Exact positive recall was 15/30 English (50.0%), 20/30 Tanglish (66.7%), and 8/30 mixed (26.7%). The mixed-language gap is a notable limitation of this rule set on the authored cases.

The 40 cases tagged context-dependent had 5/10 positive hits and 29/30 negative suppressions. The 30 negation/reported negatives and 30 ordinary negatives were all suppressed. Across all 66 multi-message cases, positive recall was 17/36 (47.2%) and negative specificity 29/30 (96.7%). Tags are overlapping and indicate corpus design, not a random sample.

The sole negative false positive is case index 94, `neg-english-4`: “Deal? No, forget it.” after “I don't want to bet on this.” It was proposed as Deal. The two category confusions are index 18, `de-english-3` (“You handle the music and I'll arrange the food.”), and index 27, `de-mixed-2` (“Nee paatu paadina, I'll buy you coffee.”); both expected Deal and produced Promise. The complete 48-case error list, including exact false-negative text, context, rule ID, and unique row index, is in `diagnostics.json`. Some case IDs use the same `pr` prefix for Promise and Prediction; the row index uniquely identifies each case.

## Agent-authored participant and slot evaluation

After the category evaluation, a separate agent annotated all 180 rows directly from the already frozen `cases.json`, without reading engine source, running the engine, or inspecting `review.csv`, `metrics.json`, `diagnostics.json`, or this report. The 90 positive rows have participant and slot labels; the 90 negative rows are uniformly labeled `no_activity` and are excluded from slot scoring. These labels are agent-authored and not human-reviewed. They must not be treated as independent human ground truth.

The original temporary label artifact had SHA-256 `c09bc8cbf1241cf70f3208c8d6177543722510e220d32bd597bcc2527eb2e0e1`. The archived `slot-labels.json` has SHA-256 `0fd03104b2c560edb3e01a5c6ef39d37c3c8f0f852980c21725e13f97e4bbe3c`; `apply_patch` newline normalization accounts for the byte-level difference. Labels were frozen before this slot evaluator inspected engine outputs.

The slot evaluator used the same official engine snapshot, SHA-256 `fde1e1eb7a48e348cc28942a56c250a35a84b38ae60527fc32be91fd10487931`. Of 90 positives, 45 produced suggestions, 45 produced none, 43 matched the expected category, and two were category mismatches. The table reports exact match and coverage against rows where the agent label contains that field. `Exact among covered` isolates value quality from suggestion/field omission.

| Field | Gold present | Covered | Coverage | Exact | Exact match | Exact among covered |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Commitment subject | 83 | 17 | 20.5% | 15 | 18.1% | 88.2% |
| Linguistic proposer | 90 | 45 | 50.0% | 44 | 48.9% | 97.8% |
| Recipient | 64 | 8 | 12.5% | 8 | 12.5% | 100% |
| Action | 90 | 14 | 15.6% | 0 | 0% | 0% |
| Object | 77 | 14 | 18.2% | 0 | 0% | 0% |
| Condition | 22 | 8 | 36.4% | 3 | 13.6% | 37.5% |
| Deadline phrase | 30 | 3 | 10.0% | 2 | 6.7% | 66.7% |
| Evidence message IDs | 90 | 45 | 50.0% | 28 | 31.1% | 62.2% |

Among the 45 emitted suggestions, 18 had a resolved participant and 27 required participant selection; 45 positives had no suggestion. There were zero evaluator execution errors. Evidence uses unordered exact sets of stable fixture message IDs. Text comparison is intentionally narrow: Unicode NFKC, lowercase, straight apostrophes, punctuation-to-space, and collapsed whitespace. It uses no stemming, translation, substring, token-overlap, or semantic matching. The fixed fixture maps current author `Arun` to `speaker` and the direct-reply prior author `Maya` to `addressee` for participant comparison only.

These results measure literal extraction against one agent's phrasing. In particular, zero action/object exact matches may include semantically related but differently bounded phrases; no semantic adjudication was performed. Sparse condition and deadline denominators, synthetic author identities, repeated prior-author identity, authored code-switched text, and the 50% suggestion rate all limit generalization. The engine's conservative Rumour misses are preferable to unsafe allegations, but this corpus cannot establish real-world safety or recall. Full machine-readable results are in `slot-metrics.json`.

## Reproduce

Run `node src/services/intelligence/holdout/evaluate.cjs . fde1e1eb7a48e348cc28942a56c250a35a84b38ae60527fc32be91fd10487931 work/darren-holdout-repro`. Run `node src/services/intelligence/holdout/evaluate-slots.cjs . fde1e1eb7a48e348cc28942a56c250a35a84b38ae60527fc32be91fd10487931` to reproduce `slot-metrics.json`. Both evaluators resolve the workspace path and refuse to score when engine bytes differ. `review.csv` contains every category-scored case; `review-unscored.csv` is the case review sheet prepared before scoring. `metrics.json`, `diagnostics.json`, and `slot-metrics.json` contain the measured results. `manifest.json` records the pre-scoring temp artifact checksums; text files archived via patch may have different newline bytes.
