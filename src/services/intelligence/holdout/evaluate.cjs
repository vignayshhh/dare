const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const rootArg = process.argv[2];
const frozenHash = process.argv[3];
const outputDir = process.argv[4];
if (!rootArg || !frozenHash || !outputDir) {
  console.error('Usage: node evaluate.cjs <workspace> <frozen-aggregate-sha256> <output-dir>');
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
  console.error('Frozen implementation hash mismatch. Refusing to score.');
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
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'cases.json'), 'utf8')).cases;
const categories = ['promise','deal','dare','prediction','rumour','verdict'];
const members = ['Arun','Maya','Meera','Priya','Rahul','Vignesh','Karthik','Kavin','Ravi'].map((name, i) => ({id:'member-'+i,name}));
const now = Date.now();
const outcomes = cases.map((sample, index) => {
  const recentMessages = sample.previous.map((body, priorIndex) => ({
    id: 'prior-'+index+'-'+priorIndex, circleId: 'blind-circle',
    authorId:'friend-'+priorIndex, authorName:'Maya', body,
    createdAt: new Date(now - (priorIndex + 1) * 60_000).toISOString(),
  }));
  const current = {
    id:'blind-'+index, circleId:'blind-circle', authorId:'speaker', authorName:'Arun',
    body:sample.text, createdAt:new Date(now).toISOString(),
    replyToId:recentMessages[0]?.id,
  };
  const result = processMessage(current, {recentMessages,members});
  return {...sample,actual:result?.category ?? null,confidence:result?.confidence ?? null,ruleId:result?.ruleId ?? null};
});
const ratio = (n,d) => d ? +(n/d*100).toFixed(1) : null;
const byCategory = categories.map(category => {
  const tp=outcomes.filter(x=>x.expected===category&&x.actual===category).length;
  const fp=outcomes.filter(x=>x.expected!==category&&x.actual===category).length;
  const fn=outcomes.filter(x=>x.expected===category&&x.actual!==category).length;
  const tn=outcomes.length-tp-fp-fn;
  return {category,tp,fp,fn,tn,precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),falsePositiveRate:ratio(fp,fp+tn)};
});
const positives=outcomes.filter(x=>x.expected!==null);
const predicted=outcomes.filter(x=>x.actual!==null);
const exact=positives.filter(x=>x.actual===x.expected).length;
const negatives=outcomes.filter(x=>x.expected===null);
const report={
  frozenHash:actualHash,total:outcomes.length,positive:positives.length,negative:negatives.length,
  exactPositiveRecall:ratio(exact,positives.length),suggestionPrecision:ratio(exact,predicted.length),
  negativeSpecificity:ratio(negatives.filter(x=>x.actual===null).length,negatives.length),
  byCategory,
  byLanguage:['english','tanglish','mixed'].map(language=>{const rows=outcomes.filter(x=>x.language===language);return {language,total:rows.length,exactAccuracy:ratio(rows.filter(x=>x.actual===x.expected).length,rows.length)}}),
  falsePositives:outcomes.filter(x=>x.expected===null&&x.actual!==null).map(x=>x.id),
  misses:outcomes.filter(x=>x.expected!==null&&x.actual===null).map(x=>x.id),
  confusions:outcomes.filter(x=>x.expected!==null&&x.actual!==null&&x.expected!==x.actual).map(x=>x.id),
};
fs.mkdirSync(outputDir,{recursive:true});
fs.writeFileSync(path.join(outputDir,'metrics.json'),JSON.stringify(report,null,2));
const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
const columns=['id','language','expected','actual','confidence','ruleId','tags','text','previous'];
const csv=[columns.join(','),...outcomes.map(x=>columns.map(k=>quote(k==='tags'?x.tags.join('|'):k==='previous'?x.previous.join(' | '):x[k])).join(','))].join('\r\n');
fs.writeFileSync(path.join(outputDir,'review.csv'),csv,'utf8');
console.log(JSON.stringify(report,null,2));

