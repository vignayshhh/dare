// Summarize a fixed evaluation without loading or changing the engine.
const fs = require('fs');
const path = require('path');
const root = __dirname;
const cases = require(path.join(root, 'cases.json')).cases;
const csv = fs.readFileSync(path.join(root, 'review.csv'), 'utf8').replace(/^\uFEFF/, '');
const lines = csv.split(/\r?\n/).filter(Boolean);
function parseCsvLine(line) {
  const cells = [];
  let i = 0;
  while (i < line.length) {
    if (line[i] !== '"') throw new Error('Expected quoted cell');
    i++;
    let cell = '';
    while (i < line.length) {
      if (line[i] === '"' && line[i + 1] === '"') { cell += '"'; i += 2; }
      else if (line[i] === '"') { i++; break; }
      else cell += line[i++];
    }
    cells.push(cell);
    if (line[i] === ',') i++;
  }
  return cells;
}
const header = lines[0].split(',');
const rows = lines.slice(1).map((line, index) => {
  const values = parseCsvLine(line);
  const record = Object.fromEntries(header.map((key, i) => [key, values[i]]));
  if (record.id !== cases[index].id || record.text !== cases[index].text) throw new Error('Review/case mismatch at ' + index);
  return {index: index + 1, id: record.id, language: record.language,
    expected: cases[index].expected, actual: record.actual || null,
    tags: cases[index].tags, text: record.text, previous: cases[index].previous,
    ruleId: record.ruleId || null, confidence: record.confidence ? Number(record.confidence) : null};
});
if (rows.length !== 180) throw new Error('Expected exactly 180 cases');
const pct = (n, d) => d ? +(100 * n / d).toFixed(1) : null;
function wilson(n, d) {
  if (!d) return null;
  const z = 1.959963984540054, p = n / d, z2 = z * z;
  const center = (p + z2 / (2 * d)) / (1 + z2 / d);
  const margin = z * Math.sqrt((p * (1 - p) + z2 / (4 * d)) / d) / (1 + z2 / d);
  return [pct(center - margin, 1), pct(center + margin, 1)];
}
function summary(subset) {
  const positive = subset.filter(r => r.expected !== null);
  const negative = subset.filter(r => r.expected === null);
  const predicted = subset.filter(r => r.actual !== null);
  const exactPositive = positive.filter(r => r.actual === r.expected).length;
  const correctNegative = negative.filter(r => r.actual === null).length;
  return {cases: subset.length, positives: positive.length, negatives: negative.length,
    exactPositive, suggestions: predicted.length, correctNegative,
    positiveRecall: pct(exactPositive, positive.length),
    suggestionPrecision: pct(exactPositive, predicted.length),
    negativeSpecificity: pct(correctNegative, negative.length),
    exactAccuracy: pct(exactPositive + correctNegative, subset.length)};
}
const categories = ['promise', 'deal', 'dare', 'prediction', 'rumour', 'verdict'];
const byCategory = Object.fromEntries(categories.map(category => {
  const tp = rows.filter(r => r.expected === category && r.actual === category).length;
  const fp = rows.filter(r => r.expected !== category && r.actual === category).length;
  const fn = rows.filter(r => r.expected === category && r.actual !== category).length;
  const tn = rows.length - tp - fp - fn;
  return [category, {tp, fp, fn, tn, precision: pct(tp, tp + fp), recall: pct(tp, tp + fn),
    falsePositiveRate: pct(fp, fp + tn), precisionWilson95: wilson(tp, tp + fp),
    recallWilson95: wilson(tp, tp + fn), falsePositiveRateWilson95: wilson(fp, fp + tn)}];
}));
const errors = rows.filter(r => r.actual !== r.expected).map(r => ({...r,
  kind: r.expected === null ? 'negative_false_positive' : r.actual === null ? 'miss' : 'category_confusion'}));
const diagnostics = {
  source: 'Fixed 180-case agent-authored sealed evaluation; final engine hash in metrics.json',
  overall: summary(rows),
  byTag: Object.fromEntries(['context-dependent', 'negation/reported', 'ordinary', 'multi-message'].map(tag =>
    [tag, summary(rows.filter(r => r.tags.includes(tag)))])),
  byLanguage: Object.fromEntries(['english', 'tanglish', 'mixed'].map(language =>
    [language, summary(rows.filter(r => r.language === language))])),
  byCategory,
  confusionMatrix: Object.fromEntries([...categories, null].map(expected => [expected ?? 'none',
    Object.fromEntries([...categories, null].map(actual => [actual ?? 'none', rows.filter(r => r.expected === expected && r.actual === actual).length]))])),
  attribution: {status: 'unmeasured', reason: 'No participant identity labels in sealed cases or subject outputs in original review CSV'},
  slots: {status: 'unmeasured', reason: 'No slot ground truth labels in sealed cases'},
  errors,
};
const out = process.argv[2];
if (!out) throw new Error('Output path required');
fs.writeFileSync(out, JSON.stringify(diagnostics, null, 2) + '\n');
console.log(JSON.stringify({overall: diagnostics.overall, byTag: diagnostics.byTag,
  byLanguage: diagnostics.byLanguage, errorCount: errors.length}, null, 2));
