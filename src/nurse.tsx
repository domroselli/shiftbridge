import { useState, type ChangeEvent } from 'react'
import { Camera, Check, FileCheck2, LoaderCircle, MessageCircle, Upload, WandSparkles } from 'lucide-react'
import type { Cred, Nurse, Role, Window } from './types.ts'
import { CITIES, FACILITY, MAYA_DEMO, MAYA_DONE, MAYA_HISTORY, MAYA_REVIEWS, mayaShifts, siteOf, ONBOARDING } from './data.ts'
import { useApp } from './store.tsx'
import { Avatar, Btn, Card, cx, Empty, H, Head, Label, Logo, Pill, Seg, Sheet, ShiftBox, ShiftRow, Slot, StatusTag, Steps, Tag, Toggle, Verified } from './ui.tsx'
import { Calendar, CredRow, ProfileBody } from './shared.tsx'
import { isBooked, SPECIALTIES } from './match.ts'
import { day, dayNum, hr, niceDay } from './util.ts'

type Doc = { file: string; number: string; expires: string }
const DOCS = [{ id: 'lic', t: 'Nursing license' }, { id: 'bls', t: 'BLS certification' }, { id: 'acls', t: 'ACLS certification' }, { id: 'cv', t: 'Resume' }] as const
const blank = { name: '', photo: '', role: 'RN' as Role, years: 0, city: 'Phoenix', radius: 15, bio: '', specialties: [] as string[], rateMin: 35, rateMax: 50 }
const STEPS = ['Your profile', 'Credentials', 'Rate and travel', 'Availability']

async function shrink(f: File) {
  const b = await createImageBitmap(f), s = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 320
  c.getContext('2d')!.drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, 320, 320); return c.toDataURL('image/jpeg', .85)
}
/** Simulated credential check: file presence and expiration dates only. */
function checkDocs(docs: Record<string, Doc>, role: Role): Cred[] {
  return DOCS.filter(d => docs[d.id] || d.id !== 'acls').map(d => {
    const x = docs[d.id], name = d.id === 'lic' ? `Arizona ${role} ${role === 'CNA' ? 'certificate' : 'license'}` : d.t
    if (!x) return { id: d.id, name, status: 'issue', note: 'Document missing' }
    const base = { id: d.id, name, file: x.file, number: x.number || undefined, expires: x.expires || undefined }
    if (d.id === 'cv') return { ...base, status: 'verified', note: 'Resume received' }
    if (!x.expires) return { ...base, status: 'issue', note: 'Expiration date missing' }
    if (d.id === 'lic' && !x.number) return { ...base, status: 'issue', note: 'License number missing' }
    const left = dayNum(x.expires) - dayNum(day(0))
    return left < 0 ? { ...base, status: 'issue', note: 'This credential is expired' } : left < 60 ? { ...base, status: 'expiring', note: `Expires in ${left} days` } : { ...base, status: 'verified', note: 'Active, no issues found' }
  })
}

export function SignUp() {
  const { update, say } = useApp()
  const [started, setStarted] = useState(false), [i, setI] = useState(0), [f, setF] = useState(blank), [docs, setDocs] = useState<Record<string, Doc>>({})
  const [av, setAv] = useState<Record<string, Window>>({}), [checked, setChecked] = useState<Cred[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const set = (p: Partial<typeof blank>) => { setF(x => ({ ...x, ...p })); setErr('') }
  const setDoc = (id: string, p: Partial<Doc>) => { setDocs(d => ({ ...d, [id]: { ...(d[id] ?? { file: '', number: '', expires: '' }), ...p } })); setChecked(null); setErr('') }
  const fill = () => {
    setF(MAYA_DEMO); setAv({ [day(1)]: { start: 7, end: 19 }, [day(3)]: { start: 7, end: 19 }, [day(6)]: { start: 15, end: 23 } }); setChecked(null); setErr('')
    setDocs({ lic: { file: 'maya-thompson-rn-license.pdf', number: 'RN-214873', expires: day(540) }, bls: { file: 'bls-card.pdf', number: '', expires: day(330) }, acls: { file: 'acls-card.pdf', number: '', expires: day(275) }, cv: { file: 'maya-thompson-resume.pdf', number: '', expires: '' } })
    say('Demo data filled')
  }
  const check = () => { setBusy(true); setTimeout(() => { setChecked(checkDocs(docs, f.role)); setBusy(false) }, 1400) }
  const next = () => {
    if (i === 0 && (!f.name.trim() || !f.bio.trim())) return setErr('Add your name and a short biography to continue.')
    if (i === 1 && !checked) return check()
    if (i === 2 && !f.specialties.length) return setErr('Select at least one specialty.')
    if (i === 3) {
      if (!Object.keys(av).length) return setErr('Add at least one available date.')
      const creds = checked!, ok = creds.every(c => c.status !== 'issue'), demo = f.name.trim() === MAYA_DEMO.name
      update(d => {
        d.nurses.push({ ...f, name: f.name.trim(), id: 'me', miles: CITIES[f.city], skills: ['Medication administration', 'Fall prevention', 'Charting'], availability: av, availableNow: false, status: ok ? 'verified' : 'pending', creds, history: demo ? MAYA_HISTORY : [], reviews: demo ? MAYA_REVIEWS : [], shiftsDone: demo ? MAYA_DONE : 0 }); d.meId = 'me'
        if (demo) d.offers.push(...mayaShifts())
      })
      return say('Profile published')
    }
    setErr(''); setI(i + 1)
  }
  if (!started) return <div className="h-full bg-ink text-white flex flex-col p-7 overflow-y-auto noscroll"><Logo light />
    <div className="flex-1 flex flex-col justify-center py-8"><h1 className="text-[42px] leading-[1.04]">Your hours, your rate, your next shift.</h1><p className="text-white/80 text-lg mt-3">Publish when you can work. Verified facilities send offers to you.</p></div>
    <Btn kind="white" className="min-h-13 text-lg" onClick={() => setStarted(true)}>Create nurse profile</Btn><p className="text-center text-white/70 text-[15px] mt-3">Free for nurses</p></div>
  return <div className="h-full flex flex-col bg-white">
    <Head title={STEPS[i]} back={() => i ? setI(i - 1) : setStarted(false)} side={<button onClick={fill} className="text-blue font-semibold text-[15px] inline-flex gap-1.5 items-center px-2 min-h-10"><WandSparkles size={16} />Fill demo data</button>} />
    <div className="flex gap-1.5 px-5 pt-3" role="img" aria-label={`Step ${i + 1} of 4`}>{STEPS.map((s, k) => <span key={s} className={cx('h-1.5 flex-1 rounded-full transition', k <= i ? 'bg-teal' : 'bg-line')} />)}</div>
    <div key={i} className="a-screen flex-1 overflow-y-auto noscroll p-5 space-y-4">
      {i === 0 && <>
        <label className="flex items-center gap-4 cursor-pointer"><span className="relative"><Avatar n={{ name: f.name, photo: f.photo }} size={84} /><span className="absolute -right-1 -bottom-1 size-8 rounded-full bg-blue text-white grid place-items-center border-2 border-white"><Camera size={15} /></span></span><span className="font-semibold text-blue">{f.photo ? 'Change photo' : 'Add a photo'}</span><input type="file" accept="image/*" className="sr-only" onChange={async e => { const x = e.target.files?.[0]; if (x) try { set({ photo: await shrink(x) }) } catch { setErr('That file could not be read. Choose a JPG or PNG.') } }} /></label>
        <Label t="Full name"><input className="field" value={f.name} onChange={e => set({ name: e.target.value })} /></Label>
        <div className="grid grid-cols-2 gap-3"><Label t="License type"><select className="field" value={f.role} onChange={e => { set({ role: e.target.value as Role }); setChecked(null) }}><option>RN</option><option>LPN</option><option>CNA</option></select></Label><Label t="Years of experience"><input type="number" min={0} max={50} className="field" value={f.years} onChange={e => set({ years: Math.max(0, +e.target.value) })} /></Label></div>
        <Label t="Biography"><textarea rows={4} className="field" value={f.bio} onChange={e => set({ bio: e.target.value })} /></Label></>}
      {i === 1 && <>
        {busy ? <div className="py-16 text-center"><LoaderCircle className="animate-spin mx-auto text-blue" size={38} /><p className="font-semibold mt-4">Checking your documents</p><p className="text-soft">Files, license number, and expiration dates</p></div>
          : checked ? <Card><h2 className="text-lg">{checked.every(c => c.status !== 'issue') ? 'Your credentials are verified' : 'Some documents need attention'}</h2><p className="text-soft text-[15px]">{checked.every(c => c.status !== 'issue') ? 'Facilities see a verified badge on your profile.' : 'Fix them here, or continue and our team reviews your profile.'}</p>{checked.map(c => <CredRow key={c.id} c={c} />)}<button className="text-blue font-semibold min-h-10" onClick={() => setChecked(null)}>Edit documents</button></Card>
            : DOCS.map(d => { const x = docs[d.id]; return <Card key={d.id}><div className="flex items-center gap-3"><span className={cx('size-10 rounded-xl grid place-items-center', x?.file ? 'bg-tealwash text-teal' : 'bg-mist text-soft')}>{x?.file ? <FileCheck2 size={20} /> : <Upload size={20} />}</span><div className="flex-1 min-w-0"><b>{d.t}</b><p className="text-[14px] text-soft truncate">{x?.file || (d.id === 'acls' ? 'Optional' : 'PDF or image')}</p></div><label className="text-blue font-semibold cursor-pointer px-2 py-2">{x?.file ? 'Replace' : 'Upload'}<input type="file" className="sr-only" aria-label={`Upload ${d.t}`} onChange={e => { const file = e.target.files?.[0]; if (file) setDoc(d.id, { file: file.name }) }} /></label></div>
              {x?.file && d.id !== 'cv' && <div className="grid grid-cols-2 gap-2 mt-3">{d.id === 'lic' && <input aria-label="License number" placeholder="License number" className="field" value={x.number} onChange={e => setDoc(d.id, { number: e.target.value })} />}<input type="date" aria-label={`${d.t} expiration date`} className="field min-w-0" value={x.expires} onChange={e => setDoc(d.id, { expires: e.target.value })} /></div>}</Card> })}
        <p className="text-[14px] text-soft">This prototype simulates verification. It doesn't contact a licensing board.</p></>}
      {i === 2 && <>
        <div><p className="font-semibold text-[15px]">Preferred hourly rate</p><p className="font-display font-bold text-[40px] leading-tight my-1">${f.rateMin} to ${f.rateMax}</p>
          <div className="dual"><div className="absolute inset-x-0 top-[11px] h-1.5 rounded-full" style={{ background: `linear-gradient(90deg,#DDE5EC ${(f.rateMin - 20) / .8}%,#1463D8 ${(f.rateMin - 20) / .8}%,#1463D8 ${(f.rateMax - 20) / .8}%,#DDE5EC ${(f.rateMax - 20) / .8}%)` }} />
            <input type="range" min={20} max={100} aria-label="Minimum hourly rate" value={f.rateMin} onChange={e => set({ rateMin: Math.min(+e.target.value, f.rateMax - 1) })} /><input type="range" min={20} max={100} aria-label="Maximum hourly rate" value={f.rateMax} onChange={e => set({ rateMax: Math.max(+e.target.value, f.rateMin + 1) })} /></div></div>
        <div className="grid grid-cols-2 gap-3"><Label t="Home city"><select className="field" value={f.city} onChange={e => set({ city: e.target.value })}>{Object.keys(CITIES).map(c => <option key={c}>{c}</option>)}</select></Label><Label t="Travel radius"><select className="field" value={f.radius} onChange={e => set({ radius: +e.target.value })}>{[5, 10, 15, 20, 25, 40].map(r => <option key={r} value={r}>{r} miles</option>)}</select></Label></div>
        <div><p className="font-semibold text-[15px] mb-2">Specialties</p><div className="flex flex-wrap gap-2">{SPECIALTIES.map(s => <Pill key={s} on={f.specialties.includes(s)} onClick={() => set({ specialties: f.specialties.includes(s) ? f.specialties.filter(x => x !== s) : [...f.specialties, s] })}>{s}</Pill>)}</div></div></>}
      {i === 3 && <><p className="text-soft">Select a date to add your hours. Facilities only see dates that you publish.</p><Card><Calendar value={av} onChange={v => { setAv(v); setErr('') }} /></Card>{av[day(1)] && <Card><p className="font-semibold mb-1">{niceDay(day(1))}</p><Slot start={av[day(1)].start} end={av[day(1)].end} /></Card>}</>}
      {err && <p role="alert" className="text-red font-semibold text-[15px]">{err}</p>}
    </div>
    <div className="p-4 border-t border-line"><Btn className="w-full min-h-13 text-lg" disabled={busy} onClick={next}>{i === 1 && !checked ? 'Check my credentials' : i === 3 ? 'Publish profile' : 'Continue'}</Btn></div>
  </div>
}

export function NurseHome() {
  const { db, update, open, tab } = useApp(), n = db.nurses.find(x => x.id === db.meId)!
  const mine = db.offers.filter(o => o.nurseId === n.id), pend = mine.filter(o => o.status === 'pending'), next = mine.filter(o => ['accepted', 'confirmed'].includes(o.status) && o.date >= day(0)).sort((a, b) => a.date.localeCompare(b.date))
  const dates = Object.keys(n.availability).filter(d => d >= day(0)).sort()
  return <div className="p-5 pb-8"><div className="flex items-center justify-between"><div><h1 className="text-[26px]">Hi, {n.name.split(' ')[0]}</h1><p className="text-soft">{n.status === 'verified' ? <>Your profile is live <Verified /></> : n.status === 'pending' ? 'Your profile is under review' : 'Your account is paused. Contact support.'}</p></div><button aria-label="View profile" onClick={() => tab('profile')}><Avatar n={n} size={54} /></button></div>
    <Card className="mt-5 flex items-center gap-3"><span className={cx('size-3 rounded-full shrink-0', n.availableNow ? 'bg-[#0aa5a0] a-pulse' : 'bg-[#b9c8d5]')} /><div className="flex-1"><b>Available now</b><p className="text-[14px] text-soft">{n.availableNow ? 'Facilities with urgent needs can find you.' : 'Turn on to get urgent offers for today.'}</p></div><Toggle label="Available now" on={n.availableNow} set={b => update(d => { d.nurses.find(x => x.id === n.id)!.availableNow = b })} /></Card>
    {pend.length > 0 && <><H>{pend.length === 1 ? 'You have an offer' : `You have ${pend.length} offers`}</H>{pend.map(o => <button key={o.id} onClick={() => open({ type: 'offer', id: o.id })} className="w-full text-left rounded-[24px] bg-ink text-white p-5 mb-3 transition hover:brightness-110"><span className="flex justify-between items-start gap-3"><span><b>{FACILITY.name}</b><span className="block font-display font-bold text-xl mt-2">{niceDay(o.date)}</span><Slot start={o.start} end={o.end} /></span>{o.urgent && <Tag tone="amber">Urgent</Tag>}</span><span className="flex justify-between items-end mt-5"><span className="font-display font-extrabold text-[38px] leading-none">${((o.end - o.start) * o.rate).toLocaleString()}</span><span className="bg-white text-ink font-semibold rounded-xl px-4 py-2">View offer</span></span></button>)}</>}
    <H side={next.length > 0 && <button onClick={() => tab('shifts')} className="text-blue font-semibold text-[15px]">See all</button>}>Next shift</H>
    {next[0] ? <button className="w-full text-left" onClick={() => open({ type: 'offer', id: next[0].id })}><Card><span className="flex justify-between gap-2"><span><b className="font-display text-lg">{niceDay(next[0].date)}</b><Slot start={next[0].start} end={next[0].end} /><span className="block text-soft text-[15px]">{siteOf(next[0]).name}</span></span><span><StatusTag s={next[0].status} /></span></span>{next[0].status === 'accepted' && <span className="block mt-4"><Steps done={next[0].steps} /><span className="block mt-3 text-blue font-semibold">Finish onboarding to confirm</span></span>}</Card></button> : <Empty title="No shifts yet">{n.status === 'verified' ? 'Facilities can see your availability and send you offers.' : 'You can receive offers after your profile is approved.'}</Empty>}
    <H side={<button onClick={() => tab('calendar')} className="text-blue font-semibold text-[15px]">Edit</button>}>Your availability</H>
    <div className="flex flex-col gap-2">{dates.map(d => <div key={d} className="flex items-center justify-between gap-3 rounded-2xl bg-tealwash text-teal px-4 py-3"><b>{niceDay(d)}</b><span className="text-[15px] whitespace-nowrap">{hr(n.availability[d].start)} to {hr(n.availability[d].end)}</span></div>)}{!dates.length && <p className="text-soft">Add dates so that facilities can find you.</p>}</div>
  </div>
}
export function NurseCalendar() {
  const { db, update, say } = useApp(), n = db.nurses.find(x => x.id === db.meId)!
  return <div className="p-5"><h1 className="text-2xl mb-1">Availability</h1><p className="text-soft mb-4">Select a date to add or change your hours.</p><Card><Calendar value={n.availability} booked={db.offers.filter(o => o.nurseId === n.id && ['accepted', 'confirmed'].includes(o.status))} onChange={v => { update(d => { d.nurses.find(x => x.id === n.id)!.availability = v }); say('Availability saved') }} /></Card></div>
}
export function NurseShifts() {
  const { db, open } = useApp(), [v, set] = useState('up')
  const g = { offers: ['pending'], up: ['accepted', 'confirmed'], past: ['completed', 'declined', 'cancelled', 'noshow'] }[v]!
  const l = db.offers.filter(o => o.nurseId === db.meId && g.includes(o.status)).sort((a, b) => v === 'past' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date))
  return <div className="p-5"><h1 className="text-2xl mb-4">Shifts</h1><Seg v={v} set={set} opts={[['offers', 'Offers'], ['up', 'Upcoming'], ['past', 'Past']]} /><div className="mt-4">{l.length ? l.map(o => <ShiftRow key={o.id} o={o} who={{ name: siteOf(o).name }} onClick={() => open({ type: 'offer', id: o.id })} />) : <Empty title={{ offers: 'No open offers', up: 'No upcoming shifts', past: 'No past shifts' }[v]!}>{v === 'past' ? 'Finished shifts appear here.' : 'Publish more dates to get more offers.'}</Empty>}</div></div>
}
export function NurseProfile() {
  const { db, update, say } = useApp(), n = db.nurses.find(x => x.id === db.meId)!, [e, setE] = useState<Nurse | null>(null)
  const ch = (p: Partial<Nurse>) => setE(x => ({ ...x!, ...p }))
  const onPhoto = async (ev: ChangeEvent<HTMLInputElement>) => { const x = ev.target.files?.[0]; if (x) try { ch({ photo: await shrink(x) }) } catch { say('Choose a JPG or PNG file') } }
  return <div className="p-5 pb-8"><ProfileBody n={n} /><Btn kind="quiet" className="w-full mt-6" onClick={() => setE(n)}>Edit profile</Btn>
    {e && <Sheet title="Edit profile" close={() => setE(null)}><div className="space-y-4"><label className="flex items-center gap-3 text-blue font-semibold cursor-pointer"><Avatar n={e} size={60} />Change photo<input type="file" accept="image/*" className="sr-only" onChange={onPhoto} /></label><Label t="Biography"><textarea rows={4} className="field" value={e.bio} onChange={x => ch({ bio: x.target.value })} /></Label>
      <div className="grid grid-cols-2 gap-3"><Label t="Minimum rate ($)"><input type="number" className="field" value={e.rateMin} onChange={x => ch({ rateMin: +x.target.value })} /></Label><Label t="Maximum rate ($)"><input type="number" className="field" value={e.rateMax} onChange={x => ch({ rateMax: +x.target.value })} /></Label></div>
      <Btn className="w-full" disabled={!e.bio.trim() || e.rateMin < 1 || e.rateMax < e.rateMin} onClick={() => { update(d => { Object.assign(d.nurses.find(x => x.id === n.id)!, { photo: e.photo, bio: e.bio, rateMin: e.rateMin, rateMax: e.rateMax }) }); setE(null); say('Profile saved') }}>Save profile</Btn></div></Sheet>}</div>
}
export function OfferScreen({ id }: { id: string }) {
  const { db, act, back, open, say } = useApp(), [ask, setAsk] = useState<'' | 'decline' | 'cancel'>('')
  const o = db.offers.find(x => x.id === id); if (!o) return null
  const site = siteOf(o), h = o.end - o.start, total = h * o.rate, clash = o.status === 'pending' && isBooked(o.nurseId, db.offers, o.date, o.start, o.end)
  return <div className="h-full flex flex-col bg-white"><Head back={back} title={o.status === 'pending' ? 'Shift offer' : 'Shift details'} side={!o.place && <button aria-label="Message facility" onClick={() => open({ type: 'chat', id: o.nurseId })} className="size-10 grid place-items-center rounded-full hover:bg-mist"><MessageCircle size={21} /></button>} />
    <div className="flex-1 overflow-y-auto noscroll p-5"><div className="flex items-center gap-3"><Avatar n={{ name: site.name }} /><div className="flex-1"><b>{site.name}</b> <Verified /><p className="text-soft text-[15px]">{site.kind}, {site.city}</p></div></div>
      <ShiftBox o={o} />
      {o.status === 'accepted' ? <><H side={<span className="text-soft text-[15px]">{o.steps} of 4</span>}>Complete onboarding</H><ol className="space-y-2.5">{ONBOARDING.map((s, i) => { const done = i < o.steps, cur = i === o.steps; return <li key={s.title} className={cx('rounded-2xl border p-4 transition', cur ? 'border-blue' : 'border-line', !done && !cur && 'opacity-60')}><div className="flex gap-3 items-center"><span className={cx('size-7 rounded-full grid place-items-center text-sm font-bold shrink-0', done ? 'bg-teal text-white' : cur ? 'bg-blue text-white' : 'bg-mist')}>{done ? <Check size={16} /> : i + 1}</span><b>{s.title}</b></div>{cur && <div className="a-fade"><p className="text-soft text-[15px] my-3">{s.body}</p><Btn className="w-full" onClick={() => act.step(o.id)}>{s.action}</Btn></div>}</li> })}</ol></> : <>
        {o.status === 'confirmed' && <div className="rounded-2xl bg-tealwash text-teal p-4 mt-4 a-fade"><b className="text-lg font-display">Your shift is confirmed</b><p>{o.place ? 'Arrive 15 minutes early and check in at the front desk.' : 'Arrive at the east entrance 15 minutes early.'}</p></div>}
        <div className="flex items-end justify-between mt-5"><div><p className="font-display font-extrabold text-[46px] leading-none">${total.toLocaleString()}</p><p className="text-soft mt-1">{h} hours at ${o.rate} an hour</p></div></div>
        <dl className="mt-5 divide-y divide-line">{[['Unit', o.unit], ['Location', site.city], ...(o.note ? [['Note', o.note]] : [])].map(([k, v]) => <div key={k} className="py-3 flex gap-4"><dt className="w-20 shrink-0 text-soft">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
        {clash && <p role="alert" className="text-red font-semibold mt-2">This offer overlaps a shift that you already accepted.</p>}</>}
      {['accepted', 'confirmed'].includes(o.status) && <button onClick={() => setAsk('cancel')} className="w-full text-red font-semibold min-h-11 mt-4">Cancel shift</button>}
    </div>
    {o.status === 'pending' && <div className="p-4 border-t border-line flex gap-3"><Btn kind="white" className="min-h-13 px-6" onClick={() => setAsk('decline')}>Decline</Btn><Btn className="flex-1 min-h-13 text-lg" disabled={clash} onClick={() => act.accept(o.id)}>Accept offer</Btn></div>}
    {ask && <Sheet title={ask === 'decline' ? 'Decline this offer?' : 'Cancel this shift?'} close={() => setAsk('')}><p className="text-soft mb-5">{ask === 'decline' ? `${site.short} gets a notification and can offer the shift to another nurse.` : `${site.short} gets a notification, and the cancellation is reported to ShiftBridge.`}</p><Btn kind="danger" className="w-full" onClick={() => { ask === 'decline' ? act.decline(o.id) : act.cancel(o.id, 'nurse'); setAsk(''); say(ask === 'decline' ? 'Offer declined' : 'Shift canceled'); back() }}>{ask === 'decline' ? 'Decline offer' : 'Cancel shift'}</Btn></Sheet>}
  </div>
}
