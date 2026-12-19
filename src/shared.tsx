import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, CircleAlert, FileCheck2, Send, Star } from 'lucide-react'
import type { Cred, Nurse, Offer, Window } from './types.ts'
import { useApp } from './store.tsx'
import { Avatar, Btn, Card, cx, Empty, Head, Sheet, Tag, Verified, Stars } from './ui.tsx'
import { day, hr, iso, niceDay, niceExp, toDate } from './util.ts'
import { FACILITY } from './data.ts'

const PRESETS: [string, Window][] = [['Day', { start: 7, end: 19 }], ['Evening', { start: 15, end: 23 }], ['Night', { start: 19, end: 31 }]]
export function HourPick({ w, set }: { w: Window; set: (w: Window) => void }) {
  return <div className="space-y-3">
    <div className="grid grid-cols-3 gap-2">{PRESETS.map(([l, p]) => { const on = w.start === p.start && w.end === p.end; return <button type="button" key={l} aria-pressed={on} onClick={() => set(p)} className={cx('rounded-xl border py-2 px-1 transition', on ? 'bg-ink text-white border-ink' : 'border-line hover:bg-mist')}><b className="block text-[15px]">{l}</b><span className="text-[13px] opacity-80">{hr(p.start)}-{hr(p.end)}</span></button> })}</div>
    <div className="grid grid-cols-2 gap-3">
      <label className="text-[15px] font-semibold">Start<select className="field mt-1 font-normal" value={w.start} onChange={e => { const s = +e.target.value; set({ start: s, end: Math.min(Math.max(w.end, s + 1), s + 24) }) }}>{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{hr(i)}</option>)}</select></label>
      <label className="text-[15px] font-semibold">End<select className="field mt-1 font-normal" value={w.end} onChange={e => set({ ...w, end: +e.target.value })}>{Array.from({ length: 24 }, (_, i) => w.start + i + 1).map(h => <option key={h} value={h}>{hr(h)}{h >= 24 ? ' (next day)' : ''}</option>)}</select></label>
    </div></div>
}

export function Calendar({ value, onChange, booked = [], readOnly }: { value: Record<string, Window>; onChange?: (v: Record<string, Window>) => void; booked?: Offer[]; readOnly?: boolean }) {
  const now = new Date(), [m, setM] = useState(0), [pick, setPick] = useState<string | null>(null), [w, setW] = useState<Window>(PRESETS[0][1])
  const first = new Date(now.getFullYear(), now.getMonth() + m, 1), count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const cells = [...Array(first.getDay()).fill(null), ...Array.from({ length: count }, (_, i) => iso(new Date(first.getFullYear(), first.getMonth(), i + 1)))] as (string | null)[]
  return <div>
    <div className="flex items-center justify-between mb-2"><b className="font-display">{first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</b>
      <span><button type="button" aria-label="Previous month" disabled={m === 0} onClick={() => setM(m - 1)} className="size-10 rounded-full hover:bg-mist inline-grid place-items-center"><ChevronLeft size={20} /></button><button type="button" aria-label="Next month" disabled={m === 3} onClick={() => setM(m + 1)} className="size-10 rounded-full hover:bg-mist inline-grid place-items-center"><ChevronRight size={20} /></button></span></div>
    <div className="grid grid-cols-7 gap-1 text-center">
      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <span key={d} className="text-[13px] text-soft pb-1">{d}</span>)}
      {cells.map((c, i) => {
        if (!c) return <span key={i} />
        const past = c < day(0), a = value[c], b = booked.some(o => o.date === c)
        return <button type="button" key={c} disabled={past || readOnly} aria-label={`${niceDay(c)}${b ? ', booked' : a ? `, available ${hr(a.start)} to ${hr(a.end)}` : ''}`} onClick={() => { setPick(c); setW(a ?? PRESETS[0][1]) }}
          className={cx('h-11 rounded-xl text-[15px] font-medium flex flex-col items-center justify-center leading-none transition', past ? 'opacity-35' : 'disabled:opacity-100', b ? 'bg-blue text-white' : a ? 'bg-tealwash text-teal font-bold' : !past && 'hover:bg-mist', c === day(0) && 'ring-2 ring-inset ring-line')}>
          {toDate(c).getDate()}{(a || b) && !past && <span className="text-[10px] mt-0.5 font-semibold">{b ? 'Shift' : `${a.start % 12 || 12}-${a.end % 12 || 12}`}</span>}</button>
      })}
    </div>
    <div className="flex gap-4 mt-3 text-[13px] text-soft"><span className="flex items-center gap-1.5"><i className="size-3 rounded bg-[#a9e3de]" />Available</span><span className="flex items-center gap-1.5"><i className="size-3 rounded bg-blue" />Booked</span></div>
    {pick && onChange && <Sheet title={niceDay(pick)} close={() => setPick(null)}><HourPick w={w} set={setW} />
      <div className="flex gap-2 mt-5">{value[pick] && <Btn kind="danger" onClick={() => { const v = { ...value }; delete v[pick]; onChange(v); setPick(null) }}>Remove</Btn>}<Btn className="flex-1" onClick={() => { onChange({ ...value, [pick]: w }); setPick(null) }}>Save availability</Btn></div></Sheet>}
  </div>
}

export const CredRow = ({ c }: { c: Cred }) => <div className="flex gap-3 py-3 border-b border-line last:border-0">
  <span className={cx('size-10 rounded-xl grid place-items-center shrink-0', c.status === 'verified' ? 'bg-tealwash text-teal' : c.status === 'expiring' ? 'bg-amberwash text-amber' : 'bg-redwash text-red')}>{c.status === 'verified' ? <FileCheck2 size={20} /> : <CircleAlert size={20} />}</span>
  <div className="flex-1 min-w-0"><div className="flex justify-between gap-2 items-start"><b className="text-[15px]">{c.name}</b><Tag tone={c.status === 'verified' ? 'teal' : c.status === 'expiring' ? 'amber' : 'red'}>{c.status === 'verified' ? 'Verified' : c.status === 'expiring' ? 'Expiring' : 'Issue'}</Tag></div>
    <p className="text-[14px] text-soft">{c.note}{c.number && `. ${c.number}`}</p>{c.expires && <p className="text-[14px] text-soft">{c.expires < day(0) ? 'Expired' : 'Expires'} {niceExp(c.expires)}</p>}</div></div>

/** Profile content that the nurse, facility, and admin all see. */
export function ProfileBody({ n }: { n: Nurse }) {
  return <>
    <div className="flex gap-4 items-center"><Avatar n={n} size={88} /><div className="min-w-0"><h1 className="text-2xl leading-tight">{n.name} {n.status === 'verified' && <Verified />}</h1>
      <p className="text-soft">{{ RN: 'Registered nurse', LPN: 'Licensed practical nurse', CNA: 'Certified nursing assistant' }[n.role]}, {n.years} years</p><p className="text-[15px] mt-0.5"><Stars n={n} /></p></div></div>
    <p className="mt-4 leading-relaxed">{n.bio}</p>
    <div className="grid grid-cols-3 mt-4 rounded-2xl bg-mist py-3 text-center divide-x divide-line">{[[`$${n.rateMin}-$${n.rateMax}`, 'per hour'], [`${n.radius} miles`, `from ${n.city}`], [String(n.shiftsDone), n.shiftsDone === 1 ? 'shift done' : 'shifts done']].map(([a, b]) => <div key={b}><b className="font-display text-[17px]">{a}</b><p className="text-[13px] text-soft">{b}</p></div>)}</div>
    <h2 className="text-lg mt-6 mb-2">Specialties and skills</h2><div className="flex flex-wrap gap-1.5">{n.specialties.map(s => <Tag key={s}>{s}</Tag>)}{n.skills.map(s => <Tag key={s} tone="gray">{s}</Tag>)}</div>
    <h2 className="text-lg mt-6">Credentials</h2><p className="text-[14px] text-soft">Checked by the credential assistant (simulated)</p>{n.creds.map(c => <CredRow key={c.id} c={c} />)}
    {n.history.length > 0 && <><h2 className="text-lg mt-6 mb-1">Experience</h2>{n.history.map(h => <div key={h.place} className="py-2"><b>{h.role}</b><p className="text-soft text-[15px]">{h.place}, {h.years}</p></div>)}</>}
    <h2 className="text-lg mt-6 mb-1">Reviews</h2>{n.reviews.length ? n.reviews.map((r, i) => <div key={i} className="py-3 border-b border-line last:border-0"><div className="flex justify-between text-[15px]"><b>{r.by}</b><span className="text-soft shrink-0">{r.when}</span></div><span className="flex my-1" aria-label={`${r.stars} out of 5 stars`}>{[1, 2, 3, 4, 5].map(s => <Star key={s} size={14} fill={s <= r.stars ? '#F0A020' : '#DDE5EC'} stroke="none" />)}</span><p className="text-[15px]">{r.text}</p></div>) : <p className="text-soft text-[15px]">Reviews appear here after the first completed shift.</p>}
  </>
}

export function Chat({ nurseId, as }: { nurseId: string; as: 'nurse' | 'facility' }) {
  const { db, act, back } = useApp(), [t, setT] = useState(''), end = useRef<HTMLDivElement>(null)
  const n = db.nurses.find(x => x.id === nurseId)!, list = db.msgs.filter(m => m.nurseId === nurseId)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [list.length])
  return <div className="h-full flex flex-col bg-mist"><Head back={back} title={as === 'nurse' ? FACILITY.name : n.name} />
    <div className="flex-1 overflow-y-auto noscroll p-4 space-y-2">{!list.length && <p className="text-center text-soft text-[15px] py-8">Ask about the shift, the unit, or parking.</p>}
      {list.map(m => <div key={m.id} className={cx('max-w-[80%] w-fit rounded-2xl px-4 py-2.5', m.from === as ? 'ml-auto bg-blue text-white rounded-br-md' : 'bg-white border border-line rounded-bl-md')}>{m.text}</div>)}<div ref={end} /></div>
    <form className="flex gap-2 p-3 bg-white border-t border-line" onSubmit={e => { e.preventDefault(); if (t.trim()) { act.message(nurseId, as, t.trim()); setT('') } }}><input aria-label="Message" className="field" placeholder="Write a message" value={t} onChange={e => setT(e.target.value)} /><Btn aria-label="Send message" disabled={!t.trim()}><Send size={19} /></Btn></form></div>
}
export function Threads({ as }: { as: 'nurse' | 'facility' }) {
  const { db, open } = useApp()
  const ids = [...new Set(db.offers.filter(o => !o.place && (as === 'facility' || o.nurseId === db.meId)).map(o => o.nurseId))]
  return <div className="p-5"><h1 className="text-2xl mb-4">Messages</h1>{ids.length ? ids.map(id => {
    const n = db.nurses.find(x => x.id === id)!, last = db.msgs.filter(m => m.nurseId === id).at(-1)
    return <button key={id} onClick={() => open({ type: 'chat', id })} className="w-full text-left flex gap-3 items-center py-3 border-b border-line"><Avatar n={as === 'nurse' ? { name: FACILITY.name } : n} /><span className="min-w-0 flex-1"><b className="block truncate">{as === 'nurse' ? FACILITY.name : n.name}</b><span className="block truncate text-soft text-[15px]">{last?.text ?? 'No messages yet'}</span></span></button>
  }) : <Empty title="No conversations yet">{as === 'nurse' ? 'A chat opens when a facility sends you an offer.' : 'A chat opens when you send a nurse an offer.'}</Empty>}</div>
}
