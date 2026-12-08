import { ConfirmAction } from './ConfirmAction';
import { useState } from 'react';
import type { TeamMember } from '../data/initialData';
import { MediaLibrary } from './MediaLibrary';
import { TeamPortrait } from './TeamPortrait';
import { portraitSettings } from '../teamPortraitSettings';

const empty = (): TeamMember => ({ id: crypto.randomUUID(), name: '', role: '', qualification: '', phone: '', email: '', photoUrl: '', languages: [], specialties: [], bio: '', activeListingsCount: 0, soldCount12Months: 0, initials: '' });
export function TeamAdmin({ members, onSave, onDelete, onReorder }: { members: TeamMember[]; onSave: (member: TeamMember, existing: boolean) => Promise<boolean>; onDelete: (id: string) => Promise<boolean>; onReorder: (ids: string[]) => Promise<boolean> }) {
  const [form, setForm] = useState<TeamMember | null>(null), [existing, setExisting] = useState(false), [busy, setBusy] = useState(false), [media, setMedia] = useState(false), [error, setError] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  async function moveMember(index: number, offset: number) {
    const target = index + offset;
    if (busy || target < 0 || target >= members.length) return;
    const ids = members.map(member => member.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setBusy(true); setError(''); setOrderStatus('Saving team order…');
    try {
      if (await onReorder(ids)) setOrderStatus('Team order saved.');
      else { setError('Team order was not saved. Check the content message above and try again.'); setOrderStatus(''); }
    } catch { setError('Team order could not be saved. Please try again.'); setOrderStatus(''); }
    finally { setBusy(false); }
  }
  if (form) return <section className="max-w-4xl space-y-5"><h2 className="text-2xl font-bold">{existing ? 'Edit team member' : 'Add team member'}</h2>
    <form className="grid sm:grid-cols-2 gap-5" onSubmit={async e => { e.preventDefault(); setBusy(true); try { if (await onSave({ ...form, initials: form.initials || form.name.split(' ').map(word => word[0]).slice(0,2).join('') }, existing)) setForm(null); } finally { setBusy(false); } }}>
      {(['name','role','qualification','phone','email','initials','activeListingsCount','soldCount12Months'] as const).map(key => <label key={key} className="admin-label">{{name:'Name',role:'Role',qualification:'Qualifications',phone:'Phone',email:'Email',initials:'Initials',activeListingsCount:'Active listing count',soldCount12Months:'Sales in last 12 months'}[key]}<input className="admin-input" required={['name','role','email'].includes(key)} type={key === 'email' ? 'email' : typeof form[key] === 'number' ? 'number' : 'text'} min={0} value={form[key]} onChange={e => setForm({ ...form, [key]: typeof form[key] === 'number' ? Number(e.target.value) : e.target.value })} /></label>)}
      <label className="admin-label sm:col-span-2">Portrait image URL<input className="admin-input" value={form.photoUrl} onChange={e => setForm({...form,photoUrl:e.target.value})} /></label>
      <div className="sm:col-span-2 space-y-4"><button type="button" className="admin-action" onClick={() => setMedia(!media)}>Upload / choose portrait</button>{media && <MediaLibrary imagesOnly onSelect={url => { setForm({...form,photoUrl:url}); setMedia(false); }} />}
        {form.photoUrl && <div className="grid sm:grid-cols-[180px_1fr] gap-5 items-start">
          <div className="relative w-[180px] aspect-square overflow-hidden bg-black"><TeamPortrait member={form} className="absolute inset-0" /></div>
          <div className="space-y-4">
            <p className="text-sm text-white/70">Crop is optional. Leave these controls unchanged to keep the current framing. The original upload is always preserved.</p>
            <label className="admin-label">Crop size ({Math.round(portraitSettings(form).zoom * 100)}%)<input type="range" min="1" max="2" step="0.05" value={portraitSettings(form).zoom} onChange={e => setForm({ ...form, photoZoom: Number(e.target.value) })} className="w-full" /></label>
            <label className="admin-label">Move left or right ({portraitSettings(form).offsetX}%)<input type="range" min="-30" max="30" step="1" value={portraitSettings(form).offsetX} onChange={e => setForm({ ...form, photoOffsetX: Number(e.target.value) })} className="w-full" /></label>
            <label className="admin-label">Move up or down ({portraitSettings(form).offsetY}%)<input type="range" min="-30" max="30" step="1" value={portraitSettings(form).offsetY} onChange={e => setForm({ ...form, photoOffsetY: Number(e.target.value) })} className="w-full" /></label>
            <button type="button" className="text-sm underline" onClick={() => setForm({ ...form, photoZoom: undefined, photoOffsetX: undefined, photoOffsetY: undefined })}>Use original framing</button>
          </div>
        </div>}
      </div>
      <label className="admin-label">Languages (comma separated)<input className="admin-input" value={form.languages.join(', ')} onChange={e => setForm({...form,languages:e.target.value.split(',').map(text=>text.trim())})} /></label>
      <label className="admin-label">Specialties (comma separated)<input className="admin-input" value={form.specialties.join(', ')} onChange={e => setForm({...form,specialties:e.target.value.split(',').map(text=>text.trim())})} /></label>
      <label className="admin-label sm:col-span-2">Biography<textarea rows={6} className="admin-input" value={form.bio} onChange={e => setForm({...form,bio:e.target.value})} /></label>
      <div className="sm:col-span-2 flex gap-3"><button disabled={busy} className="admin-action">{busy?'Saving…':'Save team member'}</button><button type="button" onClick={()=>setForm(null)} className="underline">Cancel</button></div>
    </form></section>;
  return <section className="space-y-6"><div className="flex justify-between items-center gap-4"><h2 className="text-2xl font-bold">Our team</h2><button className="admin-action" onClick={()=>{setForm(empty());setExisting(false);setError('');}}>Add team member</button></div>
    <p className="text-sm text-white/70">Use Move up or Move down to set the website order. The first four members appear on the homepage.</p>
    <p role="status" className="text-sm" aria-live="polite">{orderStatus}</p>
    {error && <p role="alert">{error}</p>}<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{members.map((member,index)=><article key={member.id} className="border border-white/20 p-5 space-y-3">{member.photoUrl&&<div className="relative w-full aspect-square overflow-hidden bg-black"><TeamPortrait member={member} className="absolute inset-0" /></div>}<h3 className="text-xl font-bold">{member.name}</h3><p className="text-sm opacity-70">{member.role}</p><p className="text-sm break-all">{member.email}</p>
      <div className="flex flex-wrap items-center gap-3 border-t border-white/15 pt-3"><span className="text-sm text-white/60">Position {index+1}</span><button type="button" aria-label={`Move ${member.name} up`} disabled={busy||index===0} onClick={()=>void moveMember(index,-1)} className="border border-white/30 px-3 py-2 text-sm disabled:opacity-35">Move up</button><button type="button" aria-label={`Move ${member.name} down`} disabled={busy||index===members.length-1} onClick={()=>void moveMember(index,1)} className="border border-white/30 px-3 py-2 text-sm disabled:opacity-35">Move down</button></div>
      <div className="flex gap-5"><button disabled={busy} className="underline disabled:opacity-35" onClick={()=>{setForm(member);setExisting(true);setMedia(false);}}>Edit {member.name}</button>{!busy&&<ConfirmAction label="Delete" message={`Delete ${member.name}’s profile?`} onConfirm={async()=>{if(!await onDelete(member.id))setError('Profile was not deleted. Check the content error above.');}}/>}</div></article>)}</div></section>;
}
