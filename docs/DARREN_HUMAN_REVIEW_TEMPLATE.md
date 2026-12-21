# Darren blinded language-review template

Use this after recruiting fluent Tamil-English reviewers. The current milestone has no human-reviewed accuracy claim.

## Reviewer instructions

Review each conversation independently without seeing Darren's prediction or another reviewer's answer. Judge the final message using the preceding messages and reply link. Select `none` when the text is grammatical but should not create a useful Circle activity.

Record one row per case with these columns:

```csv
case_id,reviewer_id,english_fluency,tamil_fluency,tanglish_frequency,category,speech_act,product_relevant,commitment_subject,proposer,recipient,action,object,condition,deadline,evidence_message_ids,ambiguous,notes
```

Allowed category values are `promise`, `deal`, `dare`, `prediction`, `rumour`, `verdict`, and `none`. Mark uncertain participant or slot values as `unknown`; do not infer identities absent from the conversation.

## Adjudication

Keep both original reviews. A third fluent reviewer resolves disagreements without seeing Darren's output. Report raw agreement, category agreement, participant agreement and adjudicated results separately. Do not tune rules against the adjudicated holdout from the same milestone.
