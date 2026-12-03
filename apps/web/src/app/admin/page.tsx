'use client';

import { PUNE_METRO_DEFAULT_BUNDLE, TransitStatus } from '@metrovoice/shared';
import { useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { UI_COPY } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export default function AdminConsolePage() {
  const { language } = useAppStore();
  const copy = UI_COPY[language];
  const [jwtToken, setJwtToken] = useState('');
  const [activeTab, setActiveTab] = useState<'alerts' | 'lines' | 'fares' | 'push' | 'audit'>('alerts');

  const [titleEn, setTitleEn] = useState('Scheduled Maintenance on Purple Line');
  const [titleMr, setTitleMr] = useState('जांभळी मार्गिकेवर नियोजित देखभाल');
  const [titleHi, setTitleHi] = useState('पर्पल लाइन पर निर्धारित रखरखाव');
  const [bodyEn, setBodyEn] = useState('Trains running with 10 min headway.');
  const [severity, setSeverity] = useState<'info' | 'warning' | 'critical'>('info');

  const [lineId, setLineId] = useState('line-1');
  const [lineStatus, setLineStatus] = useState<TransitStatus>('operational');

  const [minKm, setMinKm] = useState('0');
  const [maxKm, setMaxKm] = useState('2');
  const [baseFare, setBaseFare] = useState('10');

  const [pushTitle, setPushTitle] = useState('Pune Metro Service Update');
  const [pushBody, setPushBody] = useState('Normal service across all corridors.');
  const [pushTopic, setPushTopic] = useState('all-commuters');

  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; action: string; entity_type: string; created_at: string }>>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const previewVoice = (text: string, lang: 'en-IN' | 'mr-IN' | 'hi-IN') => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    window.speechSynthesis.speak(utterance);
  };

  const authedFetch = async (path: string, method: 'POST' | 'PUT' | 'GET', body?: unknown) => {
    setStatusMessage(null);
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${jwtToken}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    if (!res.ok) {
      setStatusMessage(`Error ${res.status}: ${json.error?.message ?? 'Unauthorized or failed'}`);
      return null;
    }
    return json;
  };

  const publishAlert = async () => {
    const data = await authedFetch('/admin/alerts', 'POST', {
      title_en: titleEn,
      title_mr: titleMr,
      title_hi: titleHi,
      body_en: bodyEn,
      body_mr: bodyEn,
      body_hi: bodyEn,
      severity,
      affected_line_ids: ['line-1'],
    });
    if (data) setStatusMessage(`Alert published (id: ${data.id ?? 'ok'})`);
  };

  const updateLineStatus = async () => {
    const data = await authedFetch('/admin/lines', 'PUT', { id: lineId, status: lineStatus });
    if (data) setStatusMessage(`Line ${lineId} updated to ${lineStatus}`);
  };

  const upsertFare = async () => {
    const data = await authedFetch('/admin/fares', 'POST', {
      min_km: Number(minKm),
      max_km: Number(maxKm),
      base_fare_inr: Number(baseFare),
      source_url: 'https://www.punemetrorail.org',
    });
    if (data) setStatusMessage(`Fare slab saved: ₹${baseFare} (${minKm}–${maxKm} km)`);
  };

  const sendPush = async () => {
    const data = await authedFetch('/admin/notifications/send', 'POST', {
      title: pushTitle,
      body: pushBody,
      topic: pushTopic,
      severity: 'info',
    });
    if (data) setStatusMessage(`Notification processed (sent: ${String(data.sent)})`);
  };

  const loadAuditLog = async () => {
    const data = await authedFetch('/admin/audit-log', 'GET');
    if (data?.data) setAuditLogs(data.data);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
      <Navbar />

      <div>
        <h1 className="text-xl font-extrabold text-white">{copy.adminTitle}</h1>
        <p className="text-xs text-zinc-400">{copy.adminSubtitle}</p>
      </div>

      <label className="block text-xs text-zinc-400">
        Supabase Operator / Admin JWT
        <input
          type="password"
          value={jwtToken}
          onChange={(e) => setJwtToken(e.target.value)}
          placeholder="Paste Bearer JWT for admin/operator actions"
          className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        {(['alerts', 'lines', 'fares', 'push', 'audit'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              if (tab === 'audit') loadAuditLog();
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold uppercase ${
              activeTab === tab ? 'bg-purple-600 text-white' : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'alerts' && (
        <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-3">
          <h2 className="text-lg font-semibold text-white">Create Multilingual Alert &amp; Voice Preview</h2>
          <div className="flex gap-2">
            <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white" />
            <button onClick={() => previewVoice(titleEn, 'en-IN')} className="rounded-lg bg-zinc-800 px-3 text-xs">Preview EN</button>
          </div>
          <div className="flex gap-2">
            <input value={titleMr} onChange={(e) => setTitleMr(e.target.value)} className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white" />
            <button onClick={() => previewVoice(titleMr, 'mr-IN')} className="rounded-lg bg-zinc-800 px-3 text-xs">Preview MR</button>
          </div>
          <div className="flex gap-2">
            <input value={titleHi} onChange={(e) => setTitleHi(e.target.value)} className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white" />
            <button onClick={() => previewVoice(titleHi, 'hi-IN')} className="rounded-lg bg-zinc-800 px-3 text-xs">Preview HI</button>
          </div>
          <textarea value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} rows={2} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white" />
          <div className="flex items-center gap-3">
            <select value={severity} onChange={(e) => setSeverity(e.target.value as typeof severity)} className="rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white">
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
            <button onClick={publishAlert} className="rounded-lg bg-purple-600 px-5 py-2 text-sm font-semibold text-white">Publish Alert</button>
          </div>
        </section>
      )}

      {activeTab === 'lines' && (
        <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-3">
          <h2 className="text-lg font-semibold text-white">Manage Line Status</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <select value={lineId} onChange={(e) => setLineId(e.target.value)} className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white">
              {PUNE_METRO_DEFAULT_BUNDLE.lines.map((l) => (
                <option key={l.id} value={l.id}>{l.name_en}</option>
              ))}
            </select>
            <select value={lineStatus} onChange={(e) => setLineStatus(e.target.value as TransitStatus)} className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-white">
              <option value="operational">Operational</option>
              <option value="under_construction">Under Construction</option>
              <option value="proposed">Proposed</option>
            </select>
          </div>
          <button onClick={updateLineStatus} className="rounded-lg bg-purple-600 px-5 py-2 text-sm font-semibold text-white">Update Line</button>
        </section>
      )}

      {activeTab === 'fares' && (
        <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-3">
          <h2 className="text-lg font-semibold text-white">Configure Distance Fare Slab</h2>
          <div className="grid grid-cols-3 gap-3">
            <input value={minKm} onChange={(e) => setMinKm(e.target.value)} placeholder="Min km" className="rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white" />
            <input value={maxKm} onChange={(e) => setMaxKm(e.target.value)} placeholder="Max km" className="rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white" />
            <input value={baseFare} onChange={(e) => setBaseFare(e.target.value)} placeholder="Fare INR" className="rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white" />
          </div>
          <button onClick={upsertFare} className="rounded-lg bg-purple-600 px-5 py-2 text-sm font-semibold text-white">Save Fare Slab</button>
        </section>
      )}

      {activeTab === 'push' && (
        <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-3">
          <h2 className="text-lg font-semibold text-white">Send Topic Push Notification (FCM)</h2>
          <input value={pushTopic} onChange={(e) => setPushTopic(e.target.value)} placeholder="Topic" className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white" />
          <input value={pushTitle} onChange={(e) => setPushTitle(e.target.value)} placeholder="Title" className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white" />
          <textarea value={pushBody} onChange={(e) => setPushBody(e.target.value)} rows={2} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-sm text-white" />
          <button onClick={sendPush} className="rounded-lg bg-purple-600 px-5 py-2 text-sm font-semibold text-white">Send Push</button>
        </section>
      )}

      {activeTab === 'audit' && (
        <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 space-y-3">
          <h2 className="text-lg font-semibold text-white">Admin Audit Log</h2>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-zinc-400">No audit entries loaded (requires valid admin/operator JWT and Supabase connection).</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {auditLogs.map((log) => (
                <li key={log.id} className="rounded bg-zinc-950 p-2 flex justify-between">
                  <span>{log.action} ({log.entity_type})</span>
                  <span className="text-zinc-500">{log.created_at}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {statusMessage && <p className="text-sm text-emerald-300">{statusMessage}</p>}
    </main>
  );
}
