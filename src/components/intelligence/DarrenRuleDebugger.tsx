'use client';

import { useState } from 'react';
import { analyzeMessage } from '@/services/intelligence';

type Analysis = ReturnType<typeof analyzeMessage>;

export function DarrenRuleDebugger() {
  const [body, setBody] = useState("If I get placed, I'll buy everyone biryani.");
  const [author, setAuthor] = useState('Rahul');
  const [people, setPeople] = useState('Rahul, Vignesh, Meera');
  const [history, setHistory] = useState('');
  const [replyTo, setReplyTo] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [inputError, setInputError] = useState('');

  const inspect = () => {
    const names = Array.from(new Set([author.trim(), ...people.split(',').map(name => name.trim())].filter(Boolean)));
    if (!body.trim() || !author.trim()) { setInputError('Enter a message and author.'); return; }
    const members = names.map((name, index) => ({ id: `debug-member-${index}`, name }));
    const recentMessages = history.split('\n').map((line, index) => {
      const separator = line.indexOf(':');
      if (separator <= 0) return null;
      const name = line.slice(0, separator).trim();
      const text = line.slice(separator + 1).trim();
      const member = members.find(item => item.name.toLowerCase() === name.toLowerCase());
      if (!member || !text) return null;
      return { id: `debug-history-${index}`, circleId: 'debug-circle', authorId: member.id,
        authorName: member.name, body: text, createdAt: new Date().toISOString() };
    }).filter((item): item is NonNullable<typeof item> => item !== null).slice(-12);
    const speaker = members.find(item => item.name.toLowerCase() === author.trim().toLowerCase())!;
    const reply = recentMessages.find(item => item.id === replyTo);
    setAnalysis(analyzeMessage({ id: 'debug-current', circleId: 'debug-circle',
      authorId: speaker.id, authorName: speaker.name, body: body.trim(),
      createdAt: new Date().toISOString(), replyToId: reply?.id }, { recentMessages, members }));
    setInputError('');
  };

  return <main className="min-h-screen bg-[#101315] px-4 py-8 text-[#f4f4f1] sm:px-8">
    <div className="mx-auto max-w-5xl">
      <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a5e0bb]">Local developer tool</p>
      <h1 className="mt-2 text-3xl font-semibold">Darren rule debugger</h1>
      <p className="mt-2 max-w-2xl text-sm text-[#b4bdb8]">Inspect a local rule decision. Inputs stay in this browser session; this page makes no database or AI request.</p>
      <p className="mt-2 text-sm text-[#b4bdb8]">Confidence is a rule score, not a calibrated probability. Missing or conflicting participant evidence requires member selection.</p>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <label className="grid gap-2 text-sm">Message
          <textarea className="min-h-28 rounded-lg border border-white/20 bg-[#1c2221] p-3" value={body} onChange={event => setBody(event.target.value)} />
        </label>
        <label className="grid gap-2 text-sm">Recent messages, one per line as Name: message
          <textarea className="min-h-28 rounded-lg border border-white/20 bg-[#1c2221] p-3" value={history} onChange={event => setHistory(event.target.value)} />
        </label>
        <label className="grid gap-2 text-sm">Author
          <input className="rounded-lg border border-white/20 bg-[#1c2221] p-3" value={author} onChange={event => setAuthor(event.target.value)} />
        </label>
        <label className="grid gap-2 text-sm">Circle members, comma separated
          <input className="rounded-lg border border-white/20 bg-[#1c2221] p-3" value={people} onChange={event => setPeople(event.target.value)} />
        </label>
      </div>
      <label className="mt-5 grid max-w-md gap-2 text-sm">Reply target
        <select className="rounded-lg border border-white/20 bg-[#1c2221] p-3" value={replyTo} onChange={event => setReplyTo(event.target.value)}>
          <option value="">No reply</option>
          {history.split('\n').map((line, index) => line.includes(':') && <option value={`debug-history-${index}`} key={index}>{line.slice(0, 90)}</option>)}
        </select>
      </label>
      <button className="mt-5 rounded-lg bg-[#a5e0bb] px-5 py-3 font-semibold text-[#102016]" onClick={inspect}>Analyze message</button>
      {inputError && <p className="mt-3 text-[#ffb3ae]" role="alert">{inputError}</p>}
      {analysis && <div className="mt-8 grid gap-5">
        <section className="rounded-xl border border-white/15 bg-[#1a201e] p-5"><h2 className="font-semibold">Result</h2>
          <p className="mt-2 text-sm">{analysis.suggestion ? `${analysis.suggestion.category} · ${analysis.suggestion.confidence}% · subject: ${analysis.suggestion.subjectName ?? 'choose member'}` : 'No suggestion'}</p>
          <p className="mt-1 text-sm text-[#bdc9c0]">Observed speech act: <strong>{analysis.observedSpeechAct}</strong></p>
          <p className="mt-2 text-sm text-[#bdc9c0]">Normalized: <code>{analysis.normalized}</code></p>
          <p className="mt-1 text-sm text-[#bdc9c0]">Tokens: {analysis.tokens.join(' | ')}</p>
          {analysis.suppressionReasons.length > 0 && <p className="mt-2 text-sm text-[#ffb3ae]">Suppressed: {analysis.suppressionReasons.join('; ')}</p>}
        </section>
        <section className="rounded-xl border border-white/15 bg-[#1a201e] p-5"><h2 className="font-semibold">Matched rules</h2>
          {analysis.matchedRules.length ? <ul className="mt-3 grid gap-2 text-sm">{analysis.matchedRules.map(rule => <li key={rule.id} className="rounded-md bg-white/5 p-2"><code>{rule.id}</code> · {rule.category} · {rule.language} · {rule.strength} · subject: {rule.subjectHint}</li>)}</ul> : <p className="mt-2 text-sm text-[#bdc9c0]">None</p>}
        </section>
        <section className="rounded-xl border border-white/15 bg-[#1a201e] p-5"><h2 className="font-semibold">Candidate categories</h2>
          {analysis.candidates.length ? <ul className="mt-3 grid gap-3 text-sm">{analysis.candidates.map(candidate => <li key={candidate.category} className="rounded-md bg-white/5 p-3">
            <strong>{candidate.category} · {candidate.confidence}%</strong><div>Rules: {candidate.ruleIds.join(', ')}</div>
            <div>Speech act: {candidate.speechAct} · relevance: {candidate.relevance}</div>
            <div>Subject: {candidate.subjectName ?? 'unknown'} ({candidate.subjectSource})</div>
            <div>Slots: proposer={candidate.slots.linguisticProposer ?? 'unknown'}; commitment subject={candidate.slots.commitmentSubject ?? 'unknown'}; recipient={candidate.slots.recipient ?? 'unknown'}; action={candidate.slots.action ?? 'unknown'}; object={candidate.slots.object ?? 'unknown'}; condition={candidate.slots.condition ?? 'none'}; deadline={candidate.slots.deadline?.phrase ?? 'none'}</div>
            <div>Evidence messages: {candidate.evidence.length ? candidate.evidence.map(item => `${item.messageId} (${item.source}: ${item.description})`).join('; ') : 'none'}</div>
            <div>Obligations: {candidate.obligations.length ? candidate.obligations.map(item => `${item.participantName ?? 'unknown participant'} → ${item.action ?? 'unknown action'}`).join('; ') : 'none'}</div>
            <div>Scoring evidence: {candidate.reasons.join('; ')}</div>
            {candidate.suppressedBy.length > 0 && <div className="text-[#ffb3ae]">Suppressed: {candidate.suppressedBy.join('; ')}</div>}
          </li>)}</ul> : <p className="mt-2 text-sm text-[#bdc9c0]">None</p>}
        </section>
      </div>}
    </div>
  </main>;
}
