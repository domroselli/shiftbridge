import { useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, CircleCheck, CircleDashed, Clock3, Minus, Plus, RefreshCw, ShieldCheck, TriangleAlert, Users, Zap } from 'lucide-react'
import type { Need, Role } from './types.ts'
import { FACILITY } from './data.ts'
import { useApp } from './store.tsx'
import { Avatar, Btn, Card, cx, H, Label, Pill, Sheet, ShiftRow, Slot, StatusTag, Verified } from './ui.tsx'
import { HourPick } from './shared.tsx'
import { Ask } from './facility.tsx'
import { availableFor, cover, coverDays, needReq, ROLES, total, week, type Coverage, type Totals } from './coverage.ts'
import { day, hr, niceDay, toDate, uid } from './util.ts'
import { isFree } from './match.ts'

const short = (d: string) => toDate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const weekday = (d: string) => d === day(0) ? 'Today' : toDate(d).toLocaleDateString('en-US', { weekday: 'short' })
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
type State = 'filled' | 'awaiting' | 'open' | 'none'
const stateOf = (t: Totals): State => !t.needed ? 'none' : t.open ? 'open' : t.awaiting ? 'awaiting' : 'filled'
const LOOK = { filled: { wash: 'bg-tealwash text-teal', dot: 'bg-[#0AA5A0]', Icon: CircleCheck, label: 'Filled' }, awaiting: { wash: 'bg-amberwash text-amber', dot: 'bg-[#E59A1A]', Icon: Clock3, label: 'Awaiting' }, open: { wash: 'bg-redwash text-red', dot: 'bg-[#D92D20]', Icon: TriangleAlert, label: 'Open' }, none: { wash: 'bg-mist text-soft', dot: 'bg-line', Icon: CircleDashed, label: 'None needed' } }

const labelOf = (c: Coverage) => c.open ? `${c.open} open` : !c.awaiting ? 'Filled' : c.offers.some(o => o.status === 'pending') ? 'Awaiting' : 'Onboarding'
function useFindFor() { const { setFind, tab } = useApp(); return (n: Need) => { setFind({ q: '', req: needReq(n), savedOnly: false, searched: true }); tab('find') } }

function Summary({ list, wide }: { list: Coverage[]; wide?: boolean }) {
  const t = total(list), cost = list.flatMap(c => c.offers).filter(o => ['confirmed', 'completed'].includes(o.status)).reduce((a, o) => a + (o.end - o.start) * o.rate, 0)
  const people = new Set(list.flatMap(c => c.offers).filter(o => ['confirmed', 'completed'].includes(o.status)).map(o => o.nurseId)).size
  return <Card><div className={cx(wide && 'flex items-center gap-10')}><div className={cx(wide && 'flex-1')}>
    <p className="font-display font-bold text-xl">{t.needed ? t.open ? `${plural(t.open, 'shift')} still ${t.open === 1 ? 'needs' : 'need'} a nurse` : t.awaiting ? 'Every shift has a nurse or an offer out' : 'Every shift is filled' : 'No shifts planned'}</p>
    <div className="flex gap-0.5 h-3 mt-3" role="img" aria-label={`${t.filled} filled, ${t.awaiting} awaiting, ${t.open} open`}>{(['filled', 'awaiting', 'open'] as const).map(k => t[k] > 0 && <span key={k} title={`${LOOK[k].label}: ${t[k]} of ${t.needed}`} style={{ flexGrow: t[k] }} className={cx('rounded-[4px] transition-all duration-500', LOOK[k].dot)} />)}{!t.needed && <span className="flex-1 rounded bg-line" />}</div>
    <dl className="flex gap-5 mt-3 text-[15px]">{(['filled', 'awaiting', 'open'] as const).map(k => <div key={k} className="flex items-center gap-1.5"><i className={cx('size-2.5 rounded-full', LOOK[k].dot)} /><dt className="text-soft">{LOOK[k].label}</dt><dd className="font-bold">{t[k]}</dd></div>)}</dl></div>
    <dl className={cx('flex', wide ? 'gap-10 border-l border-line pl-10' : 'mt-4 pt-3 border-t border-line justify-between')}>{[['Shifts needed', t.needed], ['Nurses booked', people], ['Booked cost', `$${cost.toLocaleString()}`]].map(([k, v]) => <div key={k}><dt className="text-[14px] text-soft">{k}</dt><dd className="font-display font-bold text-xl">{v}</dd></div>)}</dl></div></Card>
}
function NeedRow({ c, open }: { c: Coverage; open: () => void }) {
  const { db } = useApp(), find = useFindFor(), n = c.need, avail = c.open ? availableFor(db, n) : 0
  return <div className="flex items-center gap-3 py-3 border-b border-line last:border-0"><button onClick={open} className="flex-1 min-w-0 text-left"><span className="flex items-center gap-2"><b>{n.role}</b><span className="text-[15px]">{hr(n.start)} to {hr(n.end)}</span></span>
    <span className="block text-[15px] text-soft">{c.filled} of {n.count} filled{c.awaiting > 0 && `, ${c.awaiting} awaiting`}{c.offers.length > 0 && `. ${c.offers.map(o => db.nurses.find(x => x.id === o.nurseId)!.name.split(' ')[0]).join(', ')}`}</span>{c.open > 0 && <span className={cx('block text-[15px] font-semibold', avail ? 'text-teal' : 'text-red')}>{avail ? `${plural(avail, 'nurse')} available` : 'No exact matches yet'}</span>}</button>
    {c.open > 0 ? <Btn className="shrink-0 !min-h-10" onClick={() => find(n)}>Find a nurse</Btn> : <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold', LOOK[stateOf(total([c]))].wash)}>{labelOf(c)}</span>}</div>
}

function NeedSheet({ id, close }: { id: string; close: () => void }) {
  const { db, update, open, say } = useApp(), find = useFindFor(), n = db.needs.find(x => x.id === id); if (!n) return null
  const c = cover(db, n), avail = availableFor(db, n), min = c.filled + c.awaiting, set = (k: number) => update(d => { d.needs.find(x => x.id === id)!.count = k })
  return <Sheet title={`${n.role}, ${niceDay(n.date)}`} close={close}><Slot start={n.start} end={n.end} /><p className="text-soft">{n.unit}</p>
    <div className="flex items-center justify-between rounded-2xl bg-mist p-3 pl-4 my-4"><span><b>Nurses needed</b><span className="block text-[15px] text-soft">{c.filled} filled, {c.awaiting} awaiting, {c.open} open</span></span><span className="flex items-center gap-3"><button aria-label="Need one fewer" disabled={n.count <= Math.max(1, min)} onClick={() => set(n.count - 1)} className="size-10 rounded-full bg-white border border-line grid place-items-center"><Minus size={17} /></button><b className="font-display text-xl w-5 text-center">{n.count}</b><button aria-label="Need one more" onClick={() => set(n.count + 1)} className="size-10 rounded-full bg-white border border-line grid place-items-center"><Plus size={17} /></button></span></div>
    {c.offers.map(o => { const x = db.nurses.find(y => y.id === o.nurseId)!; return <button key={o.id} onClick={() => { close(); open({ type: 'offer', id: o.id }) }} className="w-full flex items-center gap-3 py-2.5 text-left border-b border-line"><Avatar n={x} size={42} /><span className="flex-1"><b>{x.name}</b><span className="block text-[15px] text-soft">${o.rate} an hour</span></span><StatusTag s={o.status} /></button> })}
    {c.open > 0 && <div className="mt-4"><p className="mb-2 text-[15px]">{avail ? `${plural(avail, 'verified nurse')} available for these hours.` : 'No nurse matches these hours exactly. Review close matches.'}</p><Btn className="w-full" onClick={() => { close(); find(n) }}>Find a nurse</Btn></div>}
    {!c.offers.length && <button className="w-full text-red font-semibold min-h-11 mt-2" onClick={() => { update(d => { d.needs = d.needs.filter(x => x.id !== id) }); close(); say('Shift removed') }}>Remove shift</button>}</Sheet>
}
function AddNeed({ date: d0, close }: { date: string; close: () => void }) {
  const { update, say } = useApp(), [role, setRole] = useState<Role>('RN'), [date, setDate] = useState(d0), [w, setW] = useState({ start: 7, end: 19 }), [count, setCount] = useState(1), [unit, setUnit] = useState('East wing, skilled nursing')
  return <Sheet title="Add a shift" close={close}><div className="space-y-4"><div><p className="font-semibold mb-2 text-[15px]">License</p><div className="flex gap-2">{ROLES.map(r => <Pill key={r} on={role === r} onClick={() => setRole(r)}>{r}</Pill>)}</div></div>
    <Label t="Date"><input type="date" min={day(0)} className="field" value={date} onChange={e => setDate(e.target.value)} /></Label><HourPick w={w} set={setW} />
    <div className="grid grid-cols-[1fr_2fr] gap-3"><Label t="Nurses"><input type="number" min={1} max={20} className="field" value={count || ''} onChange={e => setCount(+e.target.value)} /></Label><Label t="Unit"><input className="field" value={unit} onChange={e => setUnit(e.target.value)} /></Label></div>
    <Btn className="w-full" disabled={!date || date < day(0) || !Number.isInteger(count) || count < 1 || count > 20 || !unit.trim()} onClick={() => { update(d => { const same = d.needs.find(n => n.date === date && n.role === role && n.start === w.start && n.end === w.end); if (same) same.count += count; else d.needs.push({ id: uid(), date, ...w, role, count, unit: unit.trim() }) }); close(); say('Shift added') }}>Add shift</Btn></div></Sheet>
}

/** Desktop staffing schedule: one row per license and time slot, one column per day. */
function Schedule({ list, dates, pick }: { list: Coverage[]; dates: string[]; pick: (id: string) => void }) {
  const { db } = useApp(), rows = [...new Map(list.map(c => [`${c.need.role}|${c.need.start}|${c.need.end}`, c.need])).entries()].sort(([, a], [, b]) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.start - b.start)
  return <div className="rounded-[20px] bg-white border border-line/70 overflow-x-auto"><table className="w-full min-w-[820px] table-fixed border-collapse"><thead><tr className="border-b border-line"><th scope="col" className="w-[132px] text-left text-[14px] font-semibold text-soft p-3">Shift</th>{dates.map(d => <th scope="col" key={d} className={cx('p-2.5 text-left', d === day(0) && 'bg-bluewash/60')}><span className="block text-[14px] font-medium text-soft">{weekday(d)}</span><span className="font-display text-[15px]">{short(d)}</span></th>)}</tr></thead>
    <tbody>{rows.map(([k, r]) => <tr key={k} className="border-b border-line"><th scope="row" className="text-left p-3 align-top"><b>{r.role}</b><span className="block font-normal text-[13px] text-soft">{hr(r.start)} to {hr(r.end)}</span></th>{dates.map(d => {
      const c = list.find(x => x.need.date === d && `${x.need.role}|${x.need.start}|${x.need.end}` === k); if (!c) return <td key={d} className={cx('p-1.5', d === day(0) && 'bg-bluewash/60')}><span className="sr-only">None needed</span></td>
      const L = LOOK[stateOf(total([c]))], names = c.offers.map(o => db.nurses.find(n => n.id === o.nurseId)!)
      return <td key={d} className={cx('p-1.5 align-top', d === day(0) && 'bg-bluewash/60')}><button onClick={() => pick(c.need.id)} title={`${c.filled} filled, ${c.awaiting} awaiting, ${c.open} open`} className={cx('w-full min-h-[68px] rounded-xl p-2 text-left transition hover:brightness-95', L.wash)}><span className="flex items-center gap-1 text-[13px] font-bold whitespace-nowrap"><L.Icon size={14} className="shrink-0" />{labelOf(c)}</span><span className="block text-[13px] text-ink truncate mt-1">{names.length ? names.map(n => n.name.split(' ')[0]).join(', ') : 'No nurse yet'}</span><span className="block text-[12px] text-ink/70">{c.filled} of {c.need.count} filled</span></button></td>
    })}</tr>)}{!rows.length && <tr><td colSpan={8} className="p-8 text-center text-soft">No shifts planned for this week.</td></tr>}</tbody>
    <tfoot><tr><th scope="row" className="text-left text-[14px] p-3">Day total</th>{dates.map(d => { const t = total(list.filter(c => c.need.date === d)); return <td key={d} className={cx('p-3 text-[14px]', d === day(0) && 'bg-bluewash/60')}>{t.needed ? <><b>{t.filled} of {t.needed}</b> filled</> : <span className="text-soft">None needed</span>}</td> })}</tr></tfoot></table></div>
}
/** Phone version of the schedule: seven days, then the selected day's shifts. */
function DayPicker({ list, dates, sel, setSel }: { list: Coverage[]; dates: string[]; sel: string; setSel: (d: string) => void }) {
  return <div className="grid grid-cols-7 gap-1">{dates.map(d => { const t = total(list.filter(c => c.need.date === d)), s = stateOf(t), L = LOOK[s]; return <button key={d} aria-pressed={sel === d} aria-label={`${niceDay(d)}, ${t.needed ? `${t.filled} of ${t.needed} filled, ${t.open} open` : 'no shifts needed'}`} onClick={() => setSel(d)} className={cx('rounded-xl py-2 flex flex-col items-center gap-0.5 transition', L.wash, sel === d && 'ring-2 ring-ink')}><span className="text-[12px] text-ink/75">{weekday(d)}</span><b className="text-ink font-display text-[17px] leading-tight">{toDate(d).getDate()}</b><L.Icon size={15} /><span className="text-[12px] font-bold">{t.needed ? `${t.filled}/${t.needed}` : '-'}</span></button> })}</div>
}

export function FacilityHome() {
  const { db, wide, open, tab, setFind } = useApp(), find = useFindFor()
  const [wk, setWk] = useState(0), dates = week(wk), list = coverDays(db, dates), gaps = list.filter(c => c.open)
  const [picked, setSel] = useState<string | null>(null), sel = picked && dates.includes(picked) ? picked : gaps[0]?.need.date ?? dates[0]
  const [need, setNeed] = useState<string | null>(null), [add, setAdd] = useState(false)
  const pend = db.offers.filter(o => o.status === 'pending'), pool = db.nurses.filter(n => n.status === 'verified'), now = pool.filter(n => n.availableNow && isFree(n, db.offers, day(0))).length, exp = pool.filter(n => n.creds.some(c => c.status === 'expiring')).length
  const nav = <span className="flex items-center"><button aria-label="Previous week" disabled={!wk} onClick={() => setWk(wk - 1)} className="size-10 rounded-full grid place-items-center hover:bg-white"><ChevronLeft size={20} /></button><button aria-label="Next week" disabled={wk === 3} onClick={() => setWk(wk + 1)} className="size-10 rounded-full grid place-items-center hover:bg-white"><ChevronRight size={20} /></button></span>
  const range = `${short(dates[0])} to ${short(dates[6])}`, first = gaps[0]
  const warn = first && <div role="status" className={cx('rounded-[20px] bg-redwash p-4', wide ? 'flex items-center gap-4' : 'mt-4')}><div className="flex gap-3 flex-1"><TriangleAlert className="text-red shrink-0 mt-0.5" size={22} /><div><b>{niceDay(first.need.date)}: {first.open} {first.need.role} {first.open === 1 ? 'shift' : 'shifts'} with no nurse</b><p className="text-[15px]">{hr(first.need.start)} to {hr(first.need.end)}. {availableFor(db, first.need) ? `${plural(availableFor(db, first.need), 'nurse')} available for these hours.` : 'No exact matches yet.'}</p></div></div><Btn className={wide ? '' : 'w-full mt-3'} onClick={() => find(first.need)}>Find {first.need.role === 'RN' || first.need.role === 'LPN' ? 'an' : 'a'} {first.need.role}</Btn></div>
  const pending: ReactNode = <><H side={<button onClick={() => tab('shifts')} className="text-blue font-semibold text-[15px]">See all shifts</button>}>Offers awaiting a reply</H>{pend.map(o => <ShiftRow key={o.id} o={o} who={db.nurses.find(n => n.id === o.nurseId)!} onClick={() => open({ type: 'offer', id: o.id })} />)}{!pend.length && <p className="text-soft">No offers are waiting for a reply.</p>}</>
  const urgent = <button onClick={() => { setFind({ q: '', req: { certs: [], now: true, date: day(0) }, savedOnly: false, searched: true }); tab('find') }} className="mt-3 w-full flex items-center gap-3 rounded-[20px] bg-amberwash p-4 text-left hover:brightness-[.98]"><Zap className="text-amber" fill="currentColor" /><span className="flex-1"><b>Need someone today?</b><span className="block text-[15px]">{plural(now, 'nurse')} available now</span></span><span className="font-semibold text-amber">View</span></button>
  const protect = <><H>Coverage protection</H><Card className="divide-y divide-line !py-1">{([[ShieldCheck, 'Credential monitoring', `${pool.length} nurses monitored, ${exp} with a credential that expires soon`], [RefreshCw, 'Backup coverage', 'If a nurse cancels or does not arrive, find a replacement for the same shift'], [Users, 'The whole nurse pool', `${pool.length} verified nurses, included in your monthly subscription`]] as const).map(([I, t, s]) => <div key={t} className="flex gap-3 py-3"><I className="text-teal shrink-0 mt-0.5" size={22} /><div><b>{t}</b><p className="text-[15px] text-soft">{s}</p></div></div>)}</Card></>
  const sheets = <>{need && <NeedSheet id={need} close={() => setNeed(null)} />}{add && <AddNeed date={wide ? dates[0] : sel} close={() => setAdd(false)} />}</>
  if (wide) return <div className="@container p-7 max-w-[1400px] space-y-4"><div className="flex items-end justify-between"><div><h1 className="text-[28px] leading-tight">Staffing coverage</h1><p className="text-soft">{range}</p></div><div className="flex gap-2 items-center">{nav}<Btn kind="white" onClick={() => setAdd(true)}><Plus size={18} />Add a shift</Btn></div></div>
    {warn}<Summary list={list} wide /><Schedule list={list} dates={dates} pick={setNeed} />
    <div className="grid @4xl:grid-cols-2 gap-x-6"><div><H>Shifts to fill</H>{gaps.length ? <Card className="!py-1">{gaps.map(c => <div key={c.need.id}><p className="text-[14px] font-semibold text-soft pt-3 -mb-2">{niceDay(c.need.date)}</p><NeedRow c={c} open={() => setNeed(c.need.id)} /></div>)}</Card> : <p className="text-soft">Every shift this week has a nurse or an offer out.</p>}{pending}</div><div><div className="mt-6"><Ask />{urgent}</div>{protect}</div></div>{sheets}</div>
  const dayList = list.filter(c => c.need.date === sel)
  return <div className="p-5 pb-8"><h1 className="text-[26px] leading-tight">{FACILITY.short} <Verified /></h1><p className="text-soft">{FACILITY.kind}</p>{warn}
    <H side={nav}>{range}</H><Summary list={list} />
    <div className="mt-4"><DayPicker list={list} dates={dates} sel={sel} setSel={setSel} /></div>
    <Card className="mt-3 !pb-1"><div className="flex justify-between items-center"><b className="font-display text-lg">{niceDay(sel)}</b><button onClick={() => setAdd(true)} className="text-blue font-semibold text-[15px] min-h-10 inline-flex items-center gap-1"><Plus size={17} />Add a shift</button></div>{dayList.map(c => <NeedRow key={c.need.id} c={c} open={() => setNeed(c.need.id)} />)}{!dayList.length && <p className="text-soft py-3">No shifts needed.</p>}</Card>
    <div className="mt-5"><Ask />{urgent}</div>{pending}{protect}{sheets}</div>
}
