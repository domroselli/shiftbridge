import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Check, Heart, LoaderCircle, MapPin, MessageCircle, RefreshCw, SlidersHorizontal, Star, X } from 'lucide-react'
import type { Offer, Req, Role } from './types.ts'
import { FACILITY } from './data.ts'
import { useApp } from './store.tsx'
import { Avatar, Btn, Card, cx, Empty, H, Head, Label, Meter, Pill, Seg, Sheet, ShiftBox, ShiftRow, Stars, StatusTag, Tag, Verified } from './ui.tsx'
import { Calendar, HourPick, ProfileBody } from './shared.tsx'
import { CERTS, describe, evaluate, isFree, parseRequest, rank, SPECIALTIES, type Match } from './match.ts'
import { day, niceDay } from './util.ts'

const EXAMPLE = 'I need an RN with at least three years of geriatric experience tomorrow from 7 AM to 7 PM within 15 miles for under $55 an hour.'
const backupReq = (o: Offer, role: Role): Req => ({ role, date: o.date, start: o.start, end: o.end, certs: [], ...(o.date === day(0) ? { now: true } : {}) })

export function Ask({ compact }: { compact?: boolean }) {
  const { find, setFind, tab } = useApp(), [q, setQ] = useState(find.q), [busy, setBusy] = useState(false), alive = useRef(true), [edit, setEdit] = useState(false)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  useEffect(() => setQ(find.q), [find.q])
  const go = () => { if (!q.trim() || busy) return; setBusy(true); setTimeout(() => { if (!alive.current) return; setBusy(false); setFind({ q, req: parseRequest(q), savedOnly: false, searched: true }); setEdit(false); tab('find') }, 1100) }
  if (compact && find.q && !edit) return <button onClick={() => setEdit(true)} className="w-full flex items-center gap-3 rounded-[20px] bg-ink text-white p-4 text-left"><span className="flex-1 line-clamp-2 text-[15px]">{find.q}</span><span className="font-semibold text-[#9BE8E2]">Edit</span></button>
  return <form onSubmit={e => { e.preventDefault(); go() }} className="rounded-[24px] bg-ink text-white p-4"><label htmlFor="ask" className="font-display font-bold text-lg">Who do you need?</label>
    <textarea id="ask" rows={q ? 4 : 2} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go() } }} placeholder="Describe the shift in your own words" className="w-full bg-white/10 rounded-2xl mt-2 p-3 placeholder:text-white/65 resize-none outline-offset-0" />
    <div className="flex justify-between items-center mt-2"><button type="button" onClick={() => setQ(EXAMPLE)} className="text-[15px] font-semibold text-[#9BE8E2] min-h-10">Use an example</button><button disabled={!q.trim() || busy} className="rounded-2xl bg-white text-ink font-semibold px-4 min-h-11 inline-flex items-center gap-2">{busy ? <><LoaderCircle size={18} className="animate-spin" />Matching nurses</> : <>Find nurses<ArrowUp size={18} /></>}</button></div></form>
}

function MatchCard({ m }: { m: Match }) {
  const { db, act, open } = useApp(), n = m.nurse, saved = db.saved.includes(n.id)
  return <Card className="mb-3 relative"><button className="w-full text-left" onClick={() => open({ type: 'nurse', id: n.id })}><span className="flex gap-3 items-center"><Avatar n={n} size={60} /><span className="flex-1 min-w-0"><b className="text-[17px]">{n.name}</b> <Verified /><span className="block text-soft text-[15px]">{n.role}, {n.years} years, {n.miles} miles</span><span className="text-[15px]"><Stars n={n} /></span></span>{m.score !== null ? <Meter score={m.score} /> : <span className="text-right mr-10"><b>${n.rateMin}-${n.rateMax}</b><span className="block text-[13px] text-soft">per hour</span></span>}</span>
    {m.score !== null ? <span className="block mt-3 pr-10 text-[15px]">{m.misses.length ? <span className="text-amber font-medium">{m.misses.join('. ')}</span> : <span className="flex flex-wrap gap-x-3 gap-y-1">{m.parts.map(p => <span key={p.key} className="inline-flex items-center gap-1"><Check size={15} className="text-teal" strokeWidth={3} />{p.text}</span>)}</span>}</span> : <span className="flex flex-wrap gap-1.5 mt-3 pr-10">{n.specialties.map(s => <Tag key={s}>{s}</Tag>)}</span>}</button>
    <button aria-label={saved ? `Remove ${n.name} from saved` : `Save ${n.name}`} aria-pressed={saved} onClick={() => act.save(n.id)} className="absolute right-3 bottom-3 size-10 grid place-items-center rounded-full hover:bg-mist"><Heart size={20} className={saved ? 'text-red' : 'text-soft'} fill={saved ? 'currentColor' : 'none'} /></button></Card>
}
export function Find() {
  const { db, find, setFind } = useApp(), [sheet, setSheet] = useState(false), chips = describe(find.req)
  const all = rank(db.nurses, find.req, db.offers).filter(m => !find.savedOnly || db.saved.includes(m.nurse.id)), hit = all.filter(m => !m.misses.length), near = all.filter(m => m.misses.length)
  const drop = (k: keyof Req) => { const r = { ...find.req }; if (k === 'certs') r.certs = []; else delete r[k]; if (k === 'start') delete r.end; if (k === 'date') { delete r.start; delete r.end } setFind({ ...find, req: r }) }
  return <div className="@container p-5 pb-8 max-w-[1100px]"><h1 className="text-2xl mb-3">Find nurses</h1><Ask compact />
    <div className="flex gap-2 mt-4 overflow-x-auto noscroll -mx-5 px-5"><Pill on={false} onClick={() => setSheet(true)} className="rounded-full"><span className="inline-flex items-center gap-1.5"><SlidersHorizontal size={16} />Filters</span></Pill><Pill on={find.savedOnly} onClick={() => setFind({ ...find, savedOnly: !find.savedOnly })}>Saved</Pill></div>
    {chips.length > 0 && <div className="flex flex-wrap gap-2 mt-3" aria-label="Active filters">{chips.map(c => <button key={c.key} onClick={() => drop(c.key)} aria-label={`Remove filter: ${c.text}`} className="a-fade inline-flex items-center gap-1.5 rounded-full bg-bluewash text-blue font-semibold text-[15px] pl-3 pr-2 min-h-9">{c.text}<X size={15} /></button>)}<button onClick={() => setFind({ q: '', req: { certs: [] }, savedOnly: false, searched: false })} className="text-soft font-semibold text-[15px] px-2">Clear all</button></div>}
    {find.searched && find.q && !chips.length && <p className="mt-3 text-amber font-medium">No requirements found in that request. Mention a role, date, hours, distance, or rate.</p>}
    <H>{chips.length ? `${hit.length} ${hit.length === 1 ? 'nurse meets' : 'nurses meet'} every requirement` : find.savedOnly ? 'Saved nurses' : `${hit.length} verified nurses`}</H>
    <div className="grid @3xl:grid-cols-2 @3xl:gap-x-4">{hit.map(m => <MatchCard key={m.nurse.id} m={m} />)}</div>{!hit.length && <Empty title="No exact matches">{find.savedOnly ? 'Select the heart on a nurse to save them.' : 'Remove a filter, or review the nurses who come close.'}</Empty>}
    {near.length > 0 && <><H>Close matches</H><div className="grid @3xl:grid-cols-2 @3xl:gap-x-4">{near.map(m => <MatchCard key={m.nurse.id} m={m} />)}</div></>}
    {sheet && <Filters close={() => setSheet(false)} />}</div>
}
function Filters({ close }: { close: () => void }) {
  const { find, setFind } = useApp(), [r, setR] = useState<Req>(find.req), ch = (p: Partial<Req>) => setR({ ...r, ...p }), num = (s: string) => s ? +s : undefined
  return <Sheet title="Filters" close={close}><div className="space-y-5">
    <div><p className="font-semibold mb-2">License</p><div className="flex gap-2">{(['RN', 'LPN', 'CNA'] as Role[]).map(x => <Pill key={x} on={r.role === x} onClick={() => ch({ role: r.role === x ? undefined : x })}>{x}</Pill>)}</div></div>
    <div className="grid grid-cols-2 gap-3"><Label t="Specialty"><select className="field" value={r.specialty ?? ''} onChange={e => ch({ specialty: e.target.value || undefined })}><option value="">Any</option>{SPECIALTIES.map(s => <option key={s}>{s}</option>)}</select></Label><Label t="Minimum years"><select className="field" value={r.minYears ?? ''} onChange={e => ch({ minYears: num(e.target.value) })}><option value="">Any</option>{[...new Set([1, 2, 3, 5, 8, 10, ...(r.minYears ? [r.minYears] : [])])].sort((a, b) => a - b).map(y => <option key={y} value={y}>{y}+</option>)}</select></Label>
      <Label t="Distance (miles)"><input type="number" min={1} className="field" placeholder="Any" value={r.maxMiles ?? ''} onChange={e => ch({ maxMiles: num(e.target.value) })} /></Label><Label t="Maximum rate ($)"><input type="number" min={1} className="field" placeholder="Any" value={r.maxRate ?? ''} onChange={e => ch({ maxRate: num(e.target.value) })} /></Label></div>
    <Label t="Date"><input type="date" min={day(0)} className="field" value={r.date ?? ''} onChange={e => e.target.value ? ch({ date: e.target.value, start: r.start ?? 7, end: r.end ?? 19 }) : ch({ date: undefined, start: undefined, end: undefined })} /></Label>
    {r.date && <HourPick w={{ start: r.start ?? 7, end: r.end ?? 19 }} set={w => ch(w)} />}
    <div><p className="font-semibold mb-2">Certifications</p><div className="flex flex-wrap gap-2">{CERTS.map(c => <Pill key={c} on={r.certs.includes(c)} onClick={() => ch({ certs: r.certs.includes(c) ? r.certs.filter(x => x !== c) : [...r.certs, c] })}>{c}</Pill>)}</div></div>
    <div className="flex flex-wrap gap-2"><Pill on={r.minRating === 4.5} onClick={() => ch({ minRating: r.minRating ? undefined : 4.5 })}>4.5+ stars</Pill><Pill on={!!r.now} onClick={() => ch({ now: r.now ? undefined : true })}>Available now</Pill></div>
    <Btn className="w-full min-h-13" onClick={() => { setFind({ ...find, req: r, searched: true }); close() }}>Show nurses</Btn></div></Sheet>
}

export function NurseScreen({ id }: { id: string }) {
  const { db, act, back, open, find, setFind, tab, say } = useApp(), [offer, setOffer] = useState(false), n = db.nurses.find(x => x.id === id)!
  const m = evaluate(n, find.req, db.offers), contacted = db.offers.some(o => o.nurseId === id), saved = db.saved.includes(id)
  const today = find.req.now && !n.availability[day(0)], first = Object.keys(n.availability).filter(d => d >= day(0) && isFree(n, db.offers, d)).sort()[0]
  const d0 = find.req.date ?? (today ? day(0) : first ?? day(1)), w0 = find.req.start !== undefined && find.req.end !== undefined ? { start: find.req.start, end: find.req.end } : n.availability[d0] ?? { start: 7, end: 19 }
  const [date, setDate] = useState(d0), [w, setW] = useState(w0), [rate, setRate] = useState(Math.round(n.rateMin + (n.rateMax - n.rateMin) * 2 / 3)), [note, setNote] = useState('')
  const free = !!date && isFree(n, db.offers, date, w.start, w.end), dup = db.offers.some(o => o.nurseId === id && o.date === date && o.status === 'pending')
  return <div className="h-full flex flex-col bg-white"><Head back={back} title="Nurse profile" side={<>{contacted && <button aria-label="Message nurse" onClick={() => open({ type: 'chat', id })} className="size-10 grid place-items-center rounded-full hover:bg-mist"><MessageCircle size={21} /></button>}<button aria-label={saved ? 'Remove from saved' : 'Save nurse'} aria-pressed={saved} onClick={() => act.save(id)} className="size-10 grid place-items-center rounded-full hover:bg-mist"><Heart size={21} className={saved ? 'text-red' : ''} fill={saved ? 'currentColor' : 'none'} /></button></>} />
    <div className="flex-1 overflow-y-auto noscroll p-5">
      {m.score !== null && <div className="rounded-[20px] bg-mist p-4 mb-5"><div className="flex items-center gap-3 mb-3"><Meter score={m.score} /><div><b className="font-display text-lg">{m.misses.length ? 'Close match' : 'Meets every requirement'}</b><p className="text-soft text-[14px]">Based on your request</p></div></div>{m.parts.map(p => <div key={p.key} className="py-1.5"><div className="flex justify-between gap-3 text-[15px]"><span className="text-soft">{p.key}</span><span className={cx('font-medium text-right', !p.ok && 'text-amber')}>{p.text}</span></div><div className="h-1.5 rounded-full bg-line mt-1"><div className={cx('h-full rounded-full', p.ok ? 'bg-[#0AA5A0]' : 'bg-[#D99A3A]')} style={{ width: `${100 * p.pts / p.max}%` }} /></div></div>)}</div>}
      <ProfileBody n={n} /><h2 className="text-lg mt-6 mb-2">Availability</h2><Calendar readOnly value={n.availability} booked={db.offers.filter(o => o.nurseId === id && ['accepted', 'confirmed'].includes(o.status))} /></div>
    <div className="p-4 border-t border-line flex items-center gap-4"><div><b className="font-display text-lg">${n.rateMin}-${n.rateMax}</b><p className="text-[13px] text-soft">per hour</p></div><Btn className="flex-1 min-h-13 text-lg" disabled={n.status !== 'verified'} onClick={() => setOffer(true)}>Offer a shift</Btn></div>
    {offer && <Sheet title={`Offer ${n.name.split(' ')[0]} a shift`} close={() => setOffer(false)}><div className="space-y-4"><Label t="Date"><input type="date" min={day(0)} className="field" value={date} onChange={e => setDate(e.target.value)} /></Label><HourPick w={w} set={setW} />
      <div className="rounded-2xl bg-mist p-4"><div className="flex items-center justify-between"><div><b>Hourly rate</b><p className="text-[14px] text-soft">Prefers ${n.rateMin}-${n.rateMax}</p></div><div className="flex items-center gap-3"><button aria-label="Lower rate" onClick={() => setRate(Math.max(15, rate - 1))} className="size-11 rounded-full bg-white border border-line text-xl">−</button><b className="font-display text-2xl w-12 text-center" aria-live="polite">${rate}</b><button aria-label="Raise rate" onClick={() => setRate(rate + 1)} className="size-11 rounded-full bg-white border border-line text-xl">+</button></div></div><div className="flex justify-between border-t border-line mt-3 pt-3"><span>{w.end - w.start} hours</span><b className="font-display text-xl">${((w.end - w.start) * rate).toLocaleString()} total</b></div></div>
      <Label t="Note (optional)"><input className="field" placeholder="For example, parking or unit details" value={note} onChange={e => setNote(e.target.value)} /></Label>
      {rate < n.rateMin && <p className="text-amber font-medium text-[15px]">This rate is below the nurse's range.</p>}{(!free || dup) && <p role="alert" className="text-red font-medium text-[15px]">{dup ? 'You already have a pending offer for this date.' : `${n.name.split(' ')[0]} isn't available for these hours.`}</p>}
      <Btn className="w-full min-h-13 text-lg" disabled={!free || dup} onClick={() => { act.sendOffer({ nurseId: id, date, start: w.start, end: w.end, rate, unit: 'East wing, skilled nursing', note, urgent: !!find.req.now }); setFind({ q: '', req: { certs: [] }, savedOnly: false, searched: false }); tab('home'); say(`Offer sent to ${n.name.split(' ')[0]}`) }}>Send offer</Btn></div></Sheet>}
  </div>
}
export function FacilityShifts() {
  const { db, open } = useApp(), [v, set] = useState('up'), g = { pend: ['pending'], up: ['accepted', 'confirmed'], past: ['completed', 'declined', 'cancelled', 'noshow'] }[v]!
  const l = db.offers.filter(o => g.includes(o.status)).sort((a, b) => a.date.localeCompare(b.date))
  return <div className="@container p-5 max-w-[1100px]"><h1 className="text-2xl mb-4">Shifts</h1><Seg v={v} set={set} opts={[['pend', 'Pending'], ['up', 'Upcoming'], ['past', 'Past']]} /><div className="mt-4 grid @3xl:grid-cols-2 @3xl:gap-x-4">{l.map(o => <ShiftRow key={o.id} o={o} who={db.nurses.find(n => n.id === o.nurseId)!} onClick={() => open({ type: 'offer', id: o.id })}>{o.status === 'completed' && !o.reviewed && <p className="text-blue font-semibold mt-2 text-[15px]">Ready for your review</p>}</ShiftRow>)}{!l.length && <Empty title="Nothing here yet">Shifts appear here as their status changes.</Empty>}</div></div>
}
export function FacilityOffer({ id }: { id: string }) {
  const { db, act, back, open, tab, setFind, say } = useApp(), [ask, setAsk] = useState<'' | 'cancel' | 'noshow' | 'review'>(''), [stars, setStars] = useState(5), [text, setText] = useState('')
  const o = db.offers.find(x => x.id === id)!, n = db.nurses.find(x => x.id === o.nurseId)!, fn = n.name.split(' ')[0]
  const backup = () => { setFind({ q: '', req: backupReq(o, n.role), savedOnly: false, searched: true }); tab('find') }
  return <div className="h-full flex flex-col bg-white"><Head back={back} title="Shift details" side={<button aria-label="Message nurse" onClick={() => open({ type: 'chat', id: n.id })} className="size-10 grid place-items-center rounded-full hover:bg-mist"><MessageCircle size={21} /></button>} />
    <div className="flex-1 overflow-y-auto noscroll p-5"><button onClick={() => open({ type: 'nurse', id: n.id })} className="flex w-full text-left items-center gap-3"><Avatar n={n} size={56} /><span><b className="text-lg">{n.name}</b> <Verified /><span className="block text-soft">{n.role}, {n.years} years</span></span></button>
      <ShiftBox o={o} />
      {o.status === 'accepted' && <p className="mt-4 rounded-2xl bg-bluewash text-blue p-4 font-medium">{fn} accepted and finished {o.steps} of 4 onboarding steps.</p>}{o.status === 'confirmed' && <p className="mt-4 rounded-2xl bg-tealwash text-teal p-4 font-medium">{fn} finished onboarding. This shift is confirmed.</p>}
      <p className="font-display font-extrabold text-[40px] leading-none mt-5">${((o.end - o.start) * o.rate).toLocaleString()}</p><p className="text-soft mt-1">{o.end - o.start} hours at ${o.rate} an hour</p><p className="mt-3 flex items-center gap-2"><MapPin size={17} className="text-soft" />{o.unit}</p>
      <div className="space-y-2 mt-6">
        {o.status === 'confirmed' && <><Btn className="w-full" onClick={() => { act.complete(o.id); say('Shift completed') }}>Mark as completed</Btn><Btn kind="white" className="w-full" onClick={() => setAsk('noshow')}>Report a no-show</Btn></>}
        {['cancelled', 'noshow', 'declined'].includes(o.status) && <Btn className="w-full" onClick={backup}><RefreshCw size={18} />Find backup coverage</Btn>}
        {o.status === 'completed' && (o.reviewed ? <p className="text-soft">You reviewed this shift.</p> : <Btn className="w-full" onClick={() => setAsk('review')}>Review {fn}</Btn>)}
        {['pending', 'accepted', 'confirmed'].includes(o.status) && <button onClick={() => setAsk('cancel')} className="w-full text-red font-semibold min-h-11">{o.status === 'pending' ? 'Withdraw offer' : 'Cancel shift'}</button>}</div></div>
    {ask === 'review' && <Sheet title={`Review ${fn}`} close={() => setAsk('')}><div className="flex justify-center gap-1 mb-4">{[1, 2, 3, 4, 5].map(s => <button key={s} aria-label={`${s} ${s === 1 ? 'star' : 'stars'}`} aria-pressed={s === stars} onClick={() => setStars(s)} className="p-1.5"><Star size={34} fill={s <= stars ? '#F0A020' : '#DDE5EC'} stroke="none" /></button>)}</div><textarea rows={3} aria-label="Review" className="field" placeholder="What went well?" value={text} onChange={e => setText(e.target.value)} /><Btn className="w-full mt-4" disabled={!text.trim()} onClick={() => { act.review(o.id, stars, text.trim()); setAsk(''); say('Review posted') }}>Post review</Btn></Sheet>}
    {(ask === 'cancel' || ask === 'noshow') && <Sheet title={ask === 'noshow' ? `Report ${fn} as a no-show?` : o.status === 'pending' ? 'Withdraw this offer?' : 'Cancel this shift?'} close={() => setAsk('')}><p className="text-soft mb-5">{ask === 'noshow' ? 'ShiftBridge reviews the report. You can then find backup coverage.' : `${fn} gets a notification.`}</p><Btn kind="danger" className="w-full" onClick={() => { const was = o.status; ask === 'noshow' ? act.noShow(o.id) : act.cancel(o.id, 'facility'); setAsk(''); say(ask === 'noshow' ? 'No-show reported' : was === 'pending' ? 'Offer withdrawn' : 'Shift canceled') }}>{ask === 'noshow' ? 'Report no-show' : o.status === 'pending' ? 'Withdraw offer' : 'Cancel shift'}</Btn></Sheet>}
  </div>
}
