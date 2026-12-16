import React, { useState } from 'react';
import { developments, type Development } from '../developments';
import type { SubmitEnquiry, EnquiryReceipt } from '../enquiries';
import { EnquirySpamField } from './EnquirySpamField';
import { NewsletterOptIn } from './NewsletterOptIn';

export function FeaturedDevelopmentsHome({ onExplore }: { onExplore: (projectId?: string) => void }) {
  return <section className="bg-black text-white px-6 pb-20 sm:pb-28" aria-labelledby="featured-developments-title">
    <div className="max-w-[1200px] mx-auto border-t border-white/15 pt-12 sm:pt-16">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5 mb-9">
        <div><p className="accent-label text-xs uppercase tracking-[0.2em] mb-3">Featured developments</p><h2 id="featured-developments-title" className="font-cormorant text-4xl sm:text-5xl">Homes in Como and Claremont.</h2></div>
        <button type="button" onClick={() => onExplore()} className="accent-link text-sm text-left cursor-pointer">Explore both developments</button>
      </div>
      <div className="grid md:grid-cols-2 gap-7">
        {developments.map(project => <article key={project.id} className="group">
          <button type="button" onClick={() => onExplore(project.id)} aria-label={`Explore ${project.name}`} className="block w-full text-left cursor-pointer">
            <div className="relative aspect-[16/10] overflow-hidden"><img src={project.hero} alt={`Artist's impression of ${project.name}`} loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" /><span className="absolute left-4 bottom-4 bg-black/85 px-3 py-1.5 text-[11px]">Artist's impression</span></div>
            <div className="pt-5"><p className="text-xs uppercase tracking-[0.18em] text-white/55 mb-2">{project.suburb}</p><h3 className="font-cormorant text-3xl sm:text-4xl">{project.name}</h3><p className="mt-3 text-sm sm:text-base text-white/70 font-light leading-relaxed">{project.strapline}</p><span className="accent-link inline-block mt-5 text-sm">View development</span></div>
          </button>
        </article>)}
      </div>
    </div>
  </section>;
}

function DevelopmentEnquiry({ project, onSubmitEnquiry, onReceipt }: { project: Development; onSubmitEnquiry: SubmitEnquiry; onReceipt: (receipt: EnquiryReceipt) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [newsletterOptIn, setNewsletterOptIn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const website = String(new FormData(event.currentTarget).get('website') || '');
      const receipt = await onSubmitEnquiry({
        type: 'Property Enquiry', clientName: name.trim(), email: email.trim(), phone: phone.trim(),
        message: message.trim() || `Please contact me about ${project.name}.`,
        propertyId: `development:${project.id}`, propertyTitle: project.name, suburbOrAddress: `${project.suburb}, WA`,
        agentName: 'Wendy Chia', serviceInterest: 'Featured Development', newsletterOptIn, website,
      });
      onReceipt(receipt);
      setName(''); setEmail(''); setPhone(''); setMessage('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Please try again.');
    } finally { setBusy(false); }
  }
  return <form id={`enquire-${project.id}`} onSubmit={submit} className="border-t border-white/15 pt-8 sm:pt-10 scroll-mt-28">
    <p className="accent-label text-xs uppercase tracking-[0.18em]">Ask Wendy about {project.name}</p>
    <h3 className="font-cormorant text-3xl sm:text-4xl mt-2">Register your interest.</h3>
    <p className="text-sm text-white/65 mt-3">For pricing, availability and project details, contact Wendy Chia.</p>
    <EnquirySpamField />
    <div className="grid sm:grid-cols-2 gap-4 mt-7">
      <label className="text-xs text-white/70">Name <input className="zenu-input w-full mt-2" required maxLength={120} autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label>
      <label className="text-xs text-white/70">Email <input className="zenu-input w-full mt-2" required type="email" maxLength={254} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="text-xs text-white/70">Phone <input className="zenu-input w-full mt-2" required type="tel" maxLength={40} autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} /></label>
      <label className="text-xs text-white/70 sm:col-span-2">Your question <textarea className="zenu-input w-full mt-2 min-h-28" maxLength={3000} value={message} onChange={event => setMessage(event.target.value)} placeholder="Tell Wendy what you would like to know" /></label>
    </div>
    <div className="mt-5"><NewsletterOptIn checked={newsletterOptIn} onChange={setNewsletterOptIn} /></div>
    {error && <p role="alert" className="mt-4 text-sm text-white">{error}</p>}
    <div className="flex flex-wrap items-center gap-5 mt-7"><button type="submit" disabled={busy} className="zenu-button-outline-light disabled:opacity-60 cursor-pointer">{busy ? 'Sending…' : 'Send enquiry'}</button><a href="tel:+61403575113" className="accent-link text-sm">Call Wendy</a></div>
  </form>;
}

export function FeaturedDevelopmentsPage({ onBack, onSubmitEnquiry, onReceipt }: { onBack: () => void; onSubmitEnquiry: SubmitEnquiry; onReceipt: (receipt: EnquiryReceipt) => void }) {
  return <div className="bg-black text-white">
    <div className="max-w-[1200px] mx-auto px-6 pt-12 sm:pt-20 pb-14">
      <button type="button" onClick={onBack} className="text-sm underline underline-offset-4 text-white/75 hover:text-white cursor-pointer">Back to homepage</button>
      <p className="accent-label mt-14 text-xs uppercase tracking-[0.2em]">Featured developments</p>
      <h1 className="font-cormorant text-5xl sm:text-7xl mt-4">Homes in Como and Claremont.</h1>
      <p className="mt-6 text-base sm:text-lg text-white/70 font-light max-w-2xl leading-relaxed">From riverside leisure at Riva Como to oval-side living at The Terraces, explore the features of each address. Wendy Chia can provide current availability and pricing.</p>
      <nav aria-label="Developments on this page" className="flex flex-wrap gap-6 mt-10 text-sm">{developments.map(project => <a key={project.id} href={`#${project.id}`} className="underline underline-offset-4">{project.name}</a>)}</nav>
    </div>
    {developments.map(project => <section id={project.id} key={project.id} className="max-w-[1200px] mx-auto px-6 pb-20 sm:pb-28 scroll-mt-28">
      <div className="border-t border-white/15 pt-12 sm:pt-16">
        <p className="accent-label text-xs uppercase tracking-[0.2em]">{project.suburb}, Western Australia</p>
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mt-3"><div><h2 className="font-cormorant text-5xl sm:text-6xl">{project.name}</h2><p className="text-lg text-white/75 mt-2">{project.strapline}</p></div><div className="sm:text-right"><span className="block text-xs uppercase tracking-[0.12em] text-white/55">Expected completion October 2027</span><a href={`#enquire-${project.id}`} className="inline-block mt-4 text-sm underline underline-offset-4">Contact Wendy for details</a></div></div>
        <figure className="mt-9"><img src={project.hero} alt={`Artist's impression of ${project.name}`} className="w-full aspect-[16/9] object-cover" /><figcaption className="text-xs text-white/45 mt-2">Artist's impression. Design and finishes may change.</figcaption></figure>
        <div className="grid lg:grid-cols-[1fr_0.85fr] gap-10 lg:gap-20 mt-10 sm:mt-14">
          <div><h3 className="font-cormorant text-3xl sm:text-4xl">{project.introduction}</h3><p className="text-base text-white/70 font-light leading-relaxed mt-7">{project.detail}</p><p className="mt-6 text-sm text-white/65">For current prices and available residences, please contact Wendy.</p></div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-6"><img src={project.secondary} alt={`Artist's impression of resident spaces at ${project.name}`} loading="lazy" className="w-full aspect-[16/10] object-cover" /><div className="border-t border-white/15 pt-5"><p className="text-xs uppercase tracking-[0.16em] text-white/50 mb-4">At a glance</p><ul className="space-y-3 text-sm text-white/75">{project.highlights.map(item => <li key={item}>{item}</li>)}</ul></div></div>
        </div>
        <div className="mt-12"><DevelopmentEnquiry project={project} onSubmitEnquiry={onSubmitEnquiry} onReceipt={onReceipt} /></div>
      </div>
    </section>)}
    <p className="max-w-[1200px] mx-auto px-6 pb-20 text-xs text-white/45">Project images and descriptions are indicative. Availability, specifications and completion timing should be confirmed with Wendy and the relevant contract documents.</p>
  </div>;
}
