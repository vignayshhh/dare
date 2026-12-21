'use client';

import { useEffect, useState } from 'react';
import { circlesService } from '@/middleware/services/circles.service';

export function DarrenSettings({ circleId, enabled, owner, onChanged }: { circleId: string; enabled: boolean; owner: boolean; onChanged: () => Promise<void> }) {
  const [analyzeMessages, setAnalyzeMessages] = useState(false);
  const [mutedCategories, setMutedCategories] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void circlesService.darrenPreferences().then(value => {
      if (active) { setAnalyzeMessages(value.analyzeMessages); setMutedCategories(value.mutedCategories); }
    }).catch(() => { if (active) setError('Could not load Darren preferences.'); });
    return () => { active = false; };
  }, [circleId]);
  const save = async (action: () => Promise<unknown>, after: () => void) => {
    setBusy(true); setError('');
    try { await action(); after(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save this setting.'); }
    finally { setBusy(false); }
  };
  return <div className="darren-settings">
    <h3>Darren · Automatic Activity Suggestions</h3>
    <p>Let Darren spot potential Dares, Promises, Deals and other fun activities in your conversations.</p>
    <p>When enabled, only messages from members who also opt in are checked on devices viewing this Circle. The rule-based check uses a small window of recent Circle messages. It sends nothing to an external AI service. Suggestions never create or publish an activity without members choosing to do so.</p>
    <label className="darren-settings-switch"><span>Enable for this Circle</span><input type="checkbox" checked={enabled} disabled={!owner || busy} onChange={event => { const next = event.target.checked; void save(() => circlesService.manage(circleId, 'darren', String(next)), () => { void onChanged(); }); }} /></label>
    {!owner && <small>Only the Circle owner can change this setting.</small>}
    <label className="darren-settings-switch"><span>Analyze my messages</span><input type="checkbox" checked={analyzeMessages} disabled={busy} onChange={event => { const next = event.target.checked; void save(() => circlesService.setDarrenPreferences({ analyzeMessages: next, mutedCategories }), () => setAnalyzeMessages(next)); }} /></label>
    <small>You can opt out at any time. Your messages will stop generating Darren suggestions.</small>
    {mutedCategories.length > 0 && <div><p>Muted from my messages:</p><div className="darren-settings-mutes">{mutedCategories.map(category => <button type="button" key={category} disabled={busy} onClick={() => void save(() => circlesService.setDarrenPreferences({ analyzeMessages, mutedCategories: mutedCategories.filter(item => item !== category) }), () => setMutedCategories(items => items.filter(item => item !== category)))}>{category} ×</button>)}</div></div>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
