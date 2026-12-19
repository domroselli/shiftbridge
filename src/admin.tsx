import { useState } from 'react'
import { Building2 } from 'lucide-react'
import { useApp } from './store.tsx'
import { Avatar, Btn, Card, Empty, H, Head, Seg, Tag } from './ui.tsx'
import { ProfileBody } from './shared.tsx'

const TONE = { verified: 'teal', pending: 'amber', suspended: 'red', rejected: 'gray' } as const
const NAME = { verified: 'Verified', pending: 'Pending', suspended: 'Suspended', rejected: 'Rejected' }
export function AdminHome() {
  const { db, update, open, say } = useApp(), done = db.offers.filter(o => ['confirmed', 'completed'].includes(o.status))
  const stats: [string | number, string][] = [[db.nurses.filter(n => n.status === 'verified').length, 'verified nurses'], [db.employers.filter(n => n.status === 'verified').length, 'verified employers'], [done.length, 'shifts filled'], [`$${done.reduce((a, o) => a + (o.end - o.start) * o.rate, 0).toLocaleString()}`, 'in nurse earnings']]
  const pn = db.nurses.filter(n => n.status === 'pending'), pe = db.employers.filter(n => n.status === 'pending')
  const setN = (id: string, s: 'verified' | 'rejected') => { update(d => { d.nurses.find(n => n.id === id)!.status = s }); say(s === 'verified' ? 'Application approved' : 'Application rejected') }
  const setE = (id: string, s: 'verified' | 'rejected') => { update(d => { d.employers.find(n => n.id === id)!.status = s }); say(s === 'verified' ? 'Application approved' : 'Application rejected') }
  const Acts = ({ f }: { f: (s: 'verified' | 'rejected') => void }) => <div className="flex gap-2 mt-3"><Btn kind="white" className="flex-1" onClick={() => f('rejected')}>Reject</Btn><Btn className="flex-1" onClick={() => f('verified')}>Approve</Btn></div>
  return <div className="p-5 pb-8"><h1 className="text-[26px] mb-4">Operations</h1><div className="grid grid-cols-2 rounded-[20px] bg-white border border-line overflow-hidden">{stats.map(([a, b], i) => <div key={b} className={`p-4 border-line ${i % 2 ? '' : 'border-r'} ${i < 2 ? 'border-b' : ''}`}><b className="font-display text-[26px] leading-tight">{a}</b><p className="text-soft text-[14px]">{b}</p></div>)}</div>
    <H>Applications</H>{pn.map(n => <Card key={n.id} className="mb-3"><button onClick={() => open({ type: 'nurse', id: n.id })} className="flex w-full gap-3 items-center text-left"><Avatar n={n} /><span className="flex-1"><b>{n.name}, {n.role}</b><span className="block text-[15px] text-amber font-medium">{n.creds.filter(c => c.status === 'issue').map(c => `${c.name}: ${c.note.toLowerCase()}`).join('. ') || 'No issues found'}</span></span></button><Acts f={s => setN(n.id, s)} /></Card>)}
    {pe.map(e => <Card key={e.id} className="mb-3"><div className="flex gap-3 items-center"><span className="size-12 rounded-full bg-bluewash text-blue grid place-items-center"><Building2 size={22} /></span><div><b>{e.name}</b><p className="text-[15px] text-soft">{e.kind}, {e.city}</p></div></div><Acts f={s => setE(e.id, s)} /></Card>)}{!pn.length && !pe.length && <Empty title="No applications to review">New accounts with credential issues appear here.</Empty>}</div>
}
export function AdminAccounts() {
  const { db, update, open, say } = useApp(), [v, set] = useState('n')
  const list = v === 'n' ? db.nurses.map(n => ({ ...n, sub: `${n.role}, ${n.city}` })) : db.employers.map(e => ({ ...e, sub: `${e.kind}, ${e.city}`, photo: '' }))
  const flip = (id: string) => { const to = list.find(x => x.id === id)!.status === 'suspended' ? 'verified' : 'suspended'; update(d => { (v === 'n' ? d.nurses : d.employers).find(x => x.id === id)!.status = to }); say(to === 'suspended' ? 'Account suspended' : 'Account restored') }
  return <div className="p-5"><h1 className="text-2xl mb-4">Accounts</h1><Seg v={v} set={set} opts={[['n', 'Nurses'], ['e', 'Employers']]} /><div className="mt-3">{list.map(x => <div key={x.id} className="flex items-center gap-3 py-3 border-b border-line"><button disabled={v === 'e'} onClick={() => open({ type: 'nurse', id: x.id })} className="flex flex-1 min-w-0 gap-3 items-center text-left disabled:opacity-100"><Avatar n={x} size={42} /><span className="min-w-0"><b className="block truncate">{x.name}</b><span className="block truncate text-soft text-[14px]">{x.sub}</span></span></button>{['verified', 'suspended'].includes(x.status) ? <div className="text-right"><Tag tone={TONE[x.status]}>{NAME[x.status]}</Tag>{x.id !== 'cedar' && <button onClick={() => flip(x.id)} className="block ml-auto text-[14px] font-semibold text-blue py-1.5">{x.status === 'suspended' ? 'Restore' : 'Suspend'}</button>}</div> : <Tag tone={TONE[x.status]}>{NAME[x.status]}</Tag>}</div>)}</div></div>
}
export function AdminReports() {
  const { db, update, say } = useApp()
  return <div className="p-5"><h1 className="text-2xl mb-4">Reports</h1>{db.reports.map(r => <Card key={r.id} className="mb-3"><div className="flex justify-between gap-2"><Tag tone={r.kind === 'No-show' ? 'red' : 'amber'}>{r.kind}</Tag>{!r.open && <Tag tone="teal">Resolved</Tag>}</div><b className="block mt-2">{r.title}</b><p className="text-soft text-[15px]">{r.text}</p>{r.open && <Btn kind="quiet" className="mt-3 w-full" onClick={() => { update(d => { d.reports.find(x => x.id === r.id)!.open = false }); say('Report resolved') }}>Resolve</Btn>}</Card>)}</div>
}
export function AdminNurse({ id }: { id: string }) {
  const { db, back } = useApp(); return <div className="h-full flex flex-col bg-white"><Head back={back} title="Account review" /><div className="flex-1 overflow-y-auto noscroll p-5"><ProfileBody n={db.nurses.find(n => n.id === id)!} /></div></div>
}
