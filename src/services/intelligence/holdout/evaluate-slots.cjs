const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const rootArg = process.argv[2];
const frozenHash = process.argv[3];
const outputArg = process.argv[4];
if (!rootArg || !frozenHash) {
  console.error('Usage: node evaluate-slots.cjs <workspace> <frozen-aggregate-sha256> [output-json]');
  process.exit(2);
}

const root = path.resolve(rootArg);
const sourceFiles = [
  'src/services/intelligence/index.ts',
  'src/services/intelligence/types.ts',
  'src/services/intelligence/normalize.ts',
  'src/services/intelligence/rules.ts',
  'src/services/intelligence/processMessage.ts',
];
const hash = crypto.createHash('sha256');
for (const relative of sourceFiles) {
  hash.update(relative + '\0');
  hash.update(fs.readFileSync(path.join(root, relative)));
}
const actualHash = hash.digest('hex');
if (actualHash !== frozenHash) {
  console.error(`Frozen implementation hash mismatch: expected ${frozenHash}, got ${actualHash}. Refusing to score.`);
  process.exit(3);
}

const ts = require(path.join(root, 'node_modules', 'typescript'));
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  module._compile(compiled, filename);
};
const { processMessage } = require(path.join(root, 'src/services/intelligence/index.ts'));

const holdoutDir = __dirname;
const cases = JSON.parse(fs.readFileSync(path.join(holdoutDir, 'cases.json'), 'utf8')).cases;
const labelDocument = JSON.parse(fs.readFileSync(path.join(holdoutDir, 'slot-labels.json'), 'utf8'));
const positives = cases.map((sample, index) => ({ sample, index })).filter(({ sample }) => sample.expected !== null);
if (positives.length !== 90) throw new Error(`Expected 90 positive cases, found ${positives.length}`);

// Tolerant comparison is deliberately narrow: Unicode NFKC, lowercase, straight
// apostrophes, punctuation-to-space, and whitespace collapse. It does not use
// stemming, translation, substring matching, token overlap, or semantic aliases.
const normalize = value => value == null ? null : String(value)
  .normalize('NFKC').toLowerCase().replace(/[‘’]/g, "'")
  .replace(/[^\p{L}\p{N}']+/gu, ' ').trim().replace(/\s+/g, ' ');

// The fixture assigns stable discourse roles: current author Arun is the
// speaker; a direct-reply prior author Maya is the addressee. Named mentions are
// retained as names. This mapping is applied only to participant fields.
const normalizeParticipant = value => {
  const normalized = normalize(value);
  if (normalized === 'arun') return 'speaker';
  if (normalized === 'maya') return 'addressee';
  return normalized;
};
const present = value => value !== null && value !== undefined && String(value).trim() !== '';
const ratio = (numerator, denominator) => denominator ? +(numerator / denominator * 100).toFixed(1) : null;
const same = (gold, actual, participant = false) => {
  const normalizer = participant ? normalizeParticipant : normalize;
  return normalizer(gold) === normalizer(actual);
};
const sameSet = (gold, actual) => {
  const left = [...new Set(gold)].sort();
  const right = [...new Set(actual)].sort();
  return left.length === right.length && left.every((value, index) => value === right[index]);
};

const members = ['Arun','Maya','Meera','Priya','Rahul','Vignesh','Karthik','Kavin','Ravi']
  .map((name, index) => ({ id: `member-${index}`, name }));
const now = Date.now();
const rows = [];
let executionErrors = 0;
for (const { sample, index } of positives) {
  const gold = labelDocument.annotations[String(index)];
  if (!gold || gold.label !== sample.expected) throw new Error(`Missing or mismatched frozen label at index ${index}`);
  const recentMessages = sample.previous.map((body, priorIndex) => ({
    id: `prior-${index}-${priorIndex}`, circleId: 'blind-circle', authorId: `friend-${priorIndex}`,
    authorName: 'Maya', body, createdAt: new Date(now - (priorIndex + 1) * 60_000).toISOString(),
  }));
  const current = {
    id: `blind-${index}`, circleId: 'blind-circle', authorId: 'speaker', authorName: 'Arun',
    body: sample.text, createdAt: new Date(now).toISOString(), replyToId: recentMessages[0]?.id,
  };
  let suggestion = null;
  let error = null;
  try {
    suggestion = processMessage(current, { recentMessages, members });
  } catch (caught) {
    executionErrors += 1;
    error = caught instanceof Error ? caught.message : String(caught);
  }
  const slots = suggestion?.intent?.slots ?? {};
  const expectedEvidenceIds = gold.evidenceRows.map(row => {
    if (row === 'text') return `blind-${index}`;
    const match = /^previous\[(\d+)]$/.exec(row);
    if (!match) throw new Error(`Unsupported evidence row '${row}' at index ${index}`);
    return `prior-${index}-${match[1]}`;
  });
  const actualEvidenceIds = [...new Set((suggestion?.intent?.evidence ?? []).map(item => item.messageId))];
  rows.push({
    index, id: sample.id, expectedCategory: sample.expected, actualCategory: suggestion?.category ?? null,
    requiresSubjectSelection: suggestion?.requiresSubjectSelection ?? null, error,
    gold: {
      commitmentSubject: gold.commitmentSubject, linguisticProposer: gold.linguisticProposer,
      recipient: gold.recipient, action: gold.action, object: gold.object, condition: gold.condition,
      deadlinePhrase: gold.deadlinePhrase, evidenceMessageIds: expectedEvidenceIds,
    },
    actual: {
      commitmentSubject: slots.commitmentSubject ?? null, linguisticProposer: slots.linguisticProposer ?? null,
      recipient: slots.recipient ?? null, action: slots.action ?? null, object: slots.object ?? null,
      condition: slots.condition ?? null, deadlinePhrase: slots.deadline?.phrase ?? null,
      evidenceMessageIds: actualEvidenceIds,
    },
  });
}

const fieldDefinitions = [
  ['commitmentSubject', true], ['linguisticProposer', true], ['recipient', true],
  ['action', false], ['object', false], ['condition', false], ['deadlinePhrase', false],
];
const fields = {};
for (const [field, participant] of fieldDefinitions) {
  const goldPresentRows = rows.filter(row => present(row.gold[field]));
  const coveredRows = goldPresentRows.filter(row => present(row.actual[field]));
  const exactRows = goldPresentRows.filter(row => same(row.gold[field], row.actual[field], participant));
  const goldNullRows = rows.filter(row => !present(row.gold[field]));
  fields[field] = {
    goldPresent: goldPresentRows.length,
    outputPresent: rows.filter(row => present(row.actual[field])).length,
    coveredGold: coveredRows.length,
    coveragePct: ratio(coveredRows.length, goldPresentRows.length),
    exact: exactRows.length,
    exactMatchPct: ratio(exactRows.length, goldPresentRows.length),
    exactAmongCoveredPct: ratio(exactRows.length, coveredRows.length),
    goldNull: goldNullRows.length,
    nullAgreement: goldNullRows.filter(row => !present(row.actual[field])).length,
    falseFill: goldNullRows.filter(row => present(row.actual[field])).length,
  };
}
const evidenceExact = rows.filter(row => sameSet(row.gold.evidenceMessageIds, row.actual.evidenceMessageIds)).length;
const evidenceCovered = rows.filter(row => row.actual.evidenceMessageIds.length > 0).length;
fields.evidenceMessageIds = {
  goldPresent: rows.length, outputPresent: evidenceCovered, coveredGold: evidenceCovered,
  coveragePct: ratio(evidenceCovered, rows.length), exact: evidenceExact,
  exactMatchPct: ratio(evidenceExact, rows.length), exactAmongCoveredPct: ratio(evidenceExact, evidenceCovered),
  goldNull: 0, nullAgreement: 0, falseFill: 0,
};

const report = {
  schema: 'darren-slot-evaluation', version: 1, frozenHash: actualHash,
  labels: {
    schema: labelDocument.schema, version: labelDocument.version,
    archivedSha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(holdoutDir, 'slot-labels.json'))).digest('hex'),
    originalTempSha256: 'c09bc8cbf1241cf70f3208c8d6177543722510e220d32bd597bcc2527eb2e0e1',
    disclaimer: labelDocument.disclaimer,
  },
  scope: { positives: rows.length, negativesExcluded: cases.length - rows.length },
  comparisonPolicy: {
    denominator: 'gold-present rows for field exactMatchPct and coveragePct; all 90 positives for evidence message IDs',
    normalization: 'Unicode NFKC; lowercase; curly-to-straight apostrophes; punctuation to spaces; collapsed whitespace; no fuzzy or semantic matching',
    participantFixtureRoles: { Arun: 'speaker', Maya: 'addressee only when emitted as the fixture reply author' },
    evidence: 'unordered exact set comparison of stable fixture message IDs',
  },
  output: {
    suggestions: rows.filter(row => row.actualCategory !== null).length,
    noSuggestion: rows.filter(row => row.actualCategory === null).length,
    categoryExact: rows.filter(row => row.actualCategory === row.expectedCategory).length,
    categoryMismatch: rows.filter(row => row.actualCategory !== null && row.actualCategory !== row.expectedCategory).length,
  },
  participants: {
    unresolved: rows.filter(row => row.actualCategory !== null && row.requiresSubjectSelection === true).length,
    resolved: rows.filter(row => row.actualCategory !== null && row.requiresSubjectSelection === false).length,
    noSuggestion: rows.filter(row => row.actualCategory === null).length,
    executionErrors,
  },
  fields,
  errors: rows.filter(row => row.error).map(row => ({ index: row.index, id: row.id, error: row.error })),
};

const outputPath = outputArg ? path.resolve(outputArg) : path.join(holdoutDir, 'slot-metrics.json');
fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
