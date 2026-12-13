import { useState } from 'react';

type Summary = {
  sourceCount: number;
  added: { id: string; address: string; status: string }[];
  changed: { id: string; address: string; from: string; to: string; priceDisplay: string }[];
  missing: string[];
  warnings: string[];
};

export function IgniteImport({ onRefreshContent }: { onRefreshContent: () => Promise<boolean> }) {
  const [xml, setXml] = useState('');
  const [filename, setFilename] = useState('');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [revision, setRevision] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function run(action: 'previewIgniteImport' | 'publishIgniteImport') {
    setBusy(true);
    setMessage('');
    try {
      let currentRevision = revision;
      if (action === 'previewIgniteImport') {
        const latest = await fetch('/api/admin/content', { credentials: 'same-origin' });
        const content = await latest.json();
        if (!latest.ok) throw new Error(content.error || 'Could not load current listings.');
        currentRevision = content.revision;
      }
      const response = await fetch('/api/admin/content', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, revision: currentRevision, xml, confirmed: action === 'publishIgniteImport' }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not process this export.');
      if (action === 'previewIgniteImport') {
        setSummary(result.summary);
        setRevision(result.revision);
        setMessage('Review the changes below before publishing.');
      } else {
        await onRefreshContent();
        setXml(''); setFilename(''); setSummary(null); setRevision('');
        setMessage(`Published ${result.imported.added.length} new and ${result.imported.changed.length} updated listings. A content backup was saved.`);
      }
    } catch (error) {
      setSummary(null);
      setMessage(error instanceof Error ? error.message : 'Import failed.');
    } finally { setBusy(false); }
  }

  return <section className="border border-white/25 bg-black p-5 space-y-4">
    <div>
      <h2 className="text-lg font-bold">Import Ignite listings</h2>
      <p className="text-sm text-white/70 mt-1">Export Listings from Ignite, then choose the XML file here. Review residential and commercial changes before they go live. New off-market commercial records are skipped.</p>
      <p className="text-sm text-white/55 mt-2">Automatic updates can be connected after REA grants Listing Export API access to this website and the agency authorises it in Ignite.</p>
    </div>
    <div className="flex flex-wrap items-center gap-3">
      <label className="cursor-pointer border border-white/50 px-4 py-2 text-sm hover:bg-white/10">
        Choose XML export
        <input type="file" accept=".xml,text/xml,application/xml" className="sr-only" onChange={async event => {
          const file = event.target.files?.[0];
          setSummary(null); setRevision(''); setMessage(''); setXml(''); setFilename('');
          if (!file) return;
          if (file.size > 2500000) { setMessage('Choose an XML export under 2.5 MB.'); return; }
          setFilename(file.name); setXml(await file.text());
        }} />
      </label>
      {filename && <span className="text-sm text-white/70">{filename}</span>}
      <button type="button" disabled={!xml || busy} onClick={() => void run('previewIgniteImport')} className="bg-white text-black px-4 py-2 text-sm font-semibold disabled:opacity-50">{busy ? 'Checking…' : 'Preview changes'}</button>
    </div>
    {message && <p role="status" className="text-sm text-white">{message}</p>}
    {summary && <div className="space-y-3 text-sm border-t border-white/20 pt-4">
      <p>{summary.sourceCount} source records. {summary.added.length} new listings. {summary.changed.length} changed listings. {summary.missing.length} current listings absent from the export.</p>
      {summary.added.length > 0 && <div><h3 className="font-bold mb-1">New listings</h3><ul className="max-h-44 overflow-y-auto space-y-1 text-white/75">{summary.added.map(item => <li key={item.id}>{item.address} · {item.status}</li>)}</ul></div>}
      {summary.changed.length > 0 && <div><h3 className="font-bold mb-1">Updates</h3><ul className="max-h-44 overflow-y-auto space-y-1 text-white/75">{summary.changed.map(item => <li key={item.id}>{item.address}: {item.from} → {item.to}, {item.priceDisplay}</li>)}</ul></div>}
      {summary.missing.length > 0 && <details><summary className="cursor-pointer">Absent from export, left unchanged ({summary.missing.length})</summary><ul className="mt-2 max-h-44 overflow-y-auto text-white/75">{summary.missing.map(item => <li key={item}>{item}</li>)}</ul></details>}
      {summary.warnings.map(warning => <p key={warning} className="text-white/65">{warning}</p>)}
      {(summary.added.length > 0 || summary.changed.length > 0) && <button type="button" disabled={busy} onClick={() => void run('publishIgniteImport')} className="bg-white text-black px-4 py-2 text-sm font-semibold disabled:opacity-50">Publish reviewed changes</button>}
    </div>}
  </section>;
}
