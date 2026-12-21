# Darren conversational rule audit

## Scope and evidence

This engine proposes social activities, not general linguistic labels. A sentence can be a grammatical prediction or request without being a useful activity suggestion. The desired behavior for ordinary speculation, routine requests, ambiguous references, and personal allegations is usually silence.

The sources below informed the linguistic design. They do not validate the engine's activity labels or its accuracy. The repository's evaluation examples are agent-authored, curated regression cases; they are not a sample of real Circle conversations and have not been independently annotated by Tamil speakers.

| Primary source | Design implication |
| --- | --- |
| [Chakravarthi et al., Tamil-English corpus creation, 2020](https://aclanthology.org/2020.sltu-1.28/) | Real social comments mix languages within and between sentences and use non-native scripts. Support both Tamil and English clause structures and trailing particles. This is a sentiment corpus, not a Dare activity benchmark. |
| [Yadav et al., Normalization of Spelling Variations in Code-Mixed Data, 2022](https://aclanthology.org/2022.icon-main.33/) | Spelling variation matters, but generic phonetic rewriting can create semantic collisions. Use a small, reviewed alias vocabulary and retain unknown words. |
| [Harold F. Schiffman, Spoken Tamil: future negatives](https://ccat.sas.upenn.edu/plc/tamilweb/book/chapter6/node11.html) | Tamil future negation has person-dependent forms. Preserve negative forms instead of normalizing them into positive verbs. |
| [Schiffman, Spoken Tamil: quotatives](https://ccat.sas.upenn.edu/plc/tamilweb/book/chapter6/node22.html) | The quotative can express reports, thoughts, or intent. A `nu`/`nnu` particle alone must not suppress a message. |
| [Schiffman, Spoken Tamil: conditionals](https://ccat.sas.upenn.edu/plc/tamilweb/book/chapter6/node38.html) | Conditional morphology can have other discourse uses. A condition alone is insufficient evidence of a Deal. |
| [Cambridge English Grammar Today: will](https://dictionary.cambridge.org/grammar/british-grammar/will) | `will` can express intention, an offer, a promise, or prediction. Classify from the complete construction and conversation context. |
| [Cambridge English Grammar Today: conditional sentences](https://dictionary.cambridge.org/us/grammar/british-grammar/conditional-sentences) | Support a condition before or after its consequence. Distinguish real prospective conditions from remote hypotheticals. |
| [Cambridge English Grammar Today: dare](https://dictionary.cambridge.org/grammar/british-grammar/dare) | A directed challenge differs from ordinary uses such as `I don't dare` or a prohibition. |
| [Grover and Banati, SarcOji, 2022](https://aclanthology.org/2022.emoji-1.4/) | Sarcasm is contextual; emoji can be evidence but do not establish intent. Suppress explicit joke disclaimers and expose uncertainty rather than treating laughter as a reliable sarcasm label. |
| [British Council: requests, offers and invitations](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/requests-offers-invitations) | The same modal construction can function as a request or an offer depending on person and context. Treat `will` and `can` as speech-act evidence, not category labels. |
| [Cambridge English Grammar Today: promise](https://dictionary.cambridge.org/grammar/british-grammar/promise) | Explicit `promise` and first-person `will` can make commitments, while reported promises belong to a different speaker. Keep proposer and commitment subject separate. |
| [Traum et al., dialogue-act annotations, 2020](https://aclanthology.org/2020.coling-main.436/) | Request, accept-request, offer, promise, agreement and acknowledgement are distinct conversational functions. Model a short response through its reply relation rather than its words alone. |
| [Schiffman, Spoken Tamil: syntax](https://ccat.sas.upenn.edu/plc/tamilweb/book/chapter6/node1.html) | Tamil is generally SOV but permits alternate and afterthought orders. Support object-before-explicit-speaker commitments without treating every surface permutation as equivalent. |

The ACL Tamil-English corpora provide authentic code-mixed language evidence, not Darren activity labels. Cambridge, British Council and Penn examples are grammar references. Repository cases derived from those constructions are adapted or agent-authored and are marked as such; no web sentence is presented as a human-labelled Darren example.

## Evaluation contract

Run `npm test -- --runInBand src/services/intelligence` to execute the fixed corpus, separately reported robustness and coordinator audit cases, and behavioral tests. The evaluation prints `DARREN_CORPUS_METRICS`, `DARREN_ROBUSTNESS_METRICS`, `DARREN_AUDIT_METRICS`, and `DARREN_FRESH_METRICS` as JSON. Recorded initial and final results, including errors exposed before tuning, are in [CORPUS_RESULTS.md](__tests__/CORPUS_RESULTS.md). A passing observational test does not mean perfect detection.

For each category, precision is `TP / (TP + FP)`, recall is `TP / (TP + FN)`, and false-positive rate is `FP / (FP + TN)`. Other categories and silence are negatives in each one-vs-rest calculation. A wrong category counts as a false positive for the predicted category and a false negative for the expected category. Zero-denominator metrics are reported as unavailable, not as perfect scores.

No trustworthy pre-refactor baseline was captured before the previous untracked rule files were replaced. Therefore these results measure the current revision only; they do not establish a percentage accuracy improvement over the prior engine. The fixed development corpus is visible during refinement. Separately authored robustness examples provide additional checks but are not an independently validated field study.

The milestone also has a 180-case fixed-label sealed corpus under [`holdout/`](holdout/). Its evaluator hashes the engine before scoring and archives every case and error. A one-word direct-reply `Deal` amendment was independently identified from the written plan after an earlier aggregate run; no case content or case-level result was exposed, labels remained fixed, and the official rerun uses hash `fde1e1eb7a48e348cc28942a56c250a35a84b38ae60527fc32be91fd10487931`. For that reason this is described as sealed fixed-label evaluation with a disclosed freeze amendment, not an untouched external benchmark. It measured 47.8% positive recall, 93.5% suggestion precision and 98.9% negative specificity. Fluent-speaker review is pending.

## Structured conversation analysis

Candidates now separate speech act and product relevance from category scoring. They expose proposer, commitment subject, recipient, action, object, condition, outcome/topic, source deadline phrase, evidence message IDs and bilateral obligations. Unknown values stay null. Relative deadlines remain unresolved because the engine has no reliable conversation timezone.

Short `Okay`, `Seri da`, `Kandippa` and `Deal` responses require a valid direct reply to a matching request, challenge or bilateral proposal. The accepting author is the commitment subject; the replied-to author is retained as linguistic proposer. Stale, cross-Circle, quoted, reported, joking and differently addressed context is excluded. Promise and Deal claims with unresolved subjects are rejected server-side rather than allowing the creator to assign any Circle member.

## Debugging locally

With `npm run dev`, open `/intelligence-debugger`. Enter a message, Circle member names, optional preceding lines in `Name: message` form, and a reply target. The page shows normalization, tokens, matched stable rule IDs, observed and candidate speech acts, product relevance, slots, obligations, context evidence, confidence and suppression reasons. It performs no database or AI request and returns a not-found response in production.

The successful production build's debugger HTML was inspected: it contains the not-found page and `noindex`, and does not contain the debugger heading.

## Interpretation limits

Confidence scores are explainable rule scores, not calibrated probabilities. A high score does not establish that a speaker intended a binding commitment. Subject confirmation and the existing consent flow remain required. Dialect differences, implicit references, unfamiliar spelling, native Tamil text, and sarcasm without explicit signals remain difficult. Conservative Rumour handling intentionally sacrifices recall to avoid amplifying allegations about people.

## Integration

`processMessage(message, context)` retains its suggestion-or-null contract and deterministic Circle/message/category key. The claim API uses the same engine for authoritative revalidation. The pending Darren migration removes its separate raw keyword classifier, which would otherwise reject valid normalized paraphrases; the RPC is restricted to the trusted service role and still enforces membership, author consent, expiration, and uniqueness. This migration was already pending and has not been applied or exercised against a live database in this audit. No new query, subscription, or external service was added to message processing.

The Circle switch and personal message-analysis consent remain off by default. Cached Circles cannot enable analysis until the normal settings refresh, and disabling broadcasts gate analysis immediately. Pending suggestions hydrate at initial load and on existing Darren broadcasts, rather than on each ordinary message arrival. Local context is limited to 12 recent same-Circle messages within 30 minutes; vague supporting cues require the actual related reply target. Rumour and Verdict automatic creation remain disabled in the existing live suggestion/claim path; the pure engine and local debugger evaluate all six categories.
