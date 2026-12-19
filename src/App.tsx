import { Component, useState, type ReactNode } from 'react'
import { Bell, BriefcaseMedical, CalendarDays, Check, ChevronsUpDown, CircleUserRound, Flag, House, MessageCircle, RotateCcw, Search, Users, X, type LucideIcon } from 'lucide-react'
import { Provider, useApp, type Persona } from './store.tsx'
import { Avatar, cx, Logo, Sheet } from './ui.tsx'
import { Chat, Threads } from './shared.tsx'
import { NurseCalendar, NurseHome, NurseProfile, NurseShifts, OfferScreen, SignUp } from './nurse.tsx'
import { FacilityHome, FacilityOffer, FacilityShifts, Find, NurseScreen } from './facility.tsx'
import { AdminAccounts, AdminHome, AdminNurse, AdminReports } from './admin.tsx'
import { FACILITY } from './data.ts'

const TABS: Record<Persona, [string, string, LucideIcon][]> = {
  nurse: [['home', 'Home', House], ['calendar', 'Calendar', CalendarDays], ['shifts', 'Shifts', BriefcaseMedical], ['messages', 'Messages', MessageCircle], ['profile', 'Profile', CircleUserRound]],
  facility: [['home', 'Home', House], ['find', 'Find', Search], ['shifts', 'Shifts', BriefcaseMedical], ['messages', 'Messages', MessageCircle]],
  admin: [['home', 'Overview', House], ['accounts', 'Accounts', Users], ['reports', 'Reports', Flag]],
}
const VIEWS: Record<string, () => React.ReactNode> = {
  'nurse/home': () => <NurseHome />, 'nurse/calendar': () => <NurseCalendar />, 'nurse/shifts': () => <NurseShifts />, 'nurse/messages': () => <Threads as="nurse" />, 'nurse/profile': () => <NurseProfile />,
  'facility/home': () => <FacilityHome />, 'facility/find': () => <Find />, 'facility/shifts': () => <FacilityShifts />, 'facility/messages': () => <Threads as="facility" />,
  'admin/home': () => <AdminHome />, 'admin/accounts': () => <AdminAccounts />, 'admin/reports': () => <AdminReports />,
}
function Phone() {
  const { db, persona, nav, tab, open, act, toast } = useApp(), top = nav.stack.at(-1), me = persona === 'nurse' ? db.meId : persona
  if (persona === 'nurse' && !db.meId) return <><SignUp />{toast && <Toast key={toast.id} t={toast.text} />}</>
  const unread = db.notes.filter(n => n.to === me && !n.read), last = unread.at(-1), offers = db.offers.filter(o => o.nurseId === db.meId && o.status === 'pending').length
  return <div className="h-full flex flex-col">
    <main className="flex-1 min-h-0 relative"><div key={persona + nav.tab} className="absolute inset-0 overflow-y-auto noscroll bg-mist a-fade" inert={!!top}>{VIEWS[`${persona}/${nav.tab}`]()}</div>
      {top && <div key={nav.stack.length + top.type + top.id} className="absolute inset-0 bg-white a-screen">{top.type === 'chat' ? <Chat nurseId={top.id} as={persona as 'nurse'} /> : top.type === 'nurse' ? (persona === 'admin' ? <AdminNurse id={top.id} /> : <NurseScreen id={top.id} />) : persona === 'nurse' ? <OfferScreen id={top.id} /> : <FacilityOffer id={top.id} />}</div>}</main>
    {!top && <nav aria-label="Main" className="shrink-0 flex bg-white border-t border-line px-1 pb-[max(.4rem,env(safe-area-inset-bottom))] pt-1.5">{TABS[persona].map(([k, l, I]) => <button key={k} onClick={() => tab(k)} aria-current={nav.tab === k ? 'page' : undefined} className={cx('relative flex-1 min-h-13 flex flex-col items-center justify-center gap-0.5 text-[12px] font-semibold rounded-xl transition', nav.tab === k ? 'text-blue' : 'text-soft')}><I size={23} strokeWidth={nav.tab === k ? 2.5 : 2} />{l}{persona === 'nurse' && k === 'shifts' && offers > 0 && <span className="absolute top-0.5 left-1/2 ml-1.5 bg-red text-white text-[11px] min-w-5 h-5 rounded-full grid place-items-center">{offers}</span>}</button>)}</nav>}
    {last && <div key={last.id} role="status" className="a-drop absolute z-50 top-3 inset-x-3 rounded-[22px] bg-white shadow-[0_12px_40px_#0b294240] border border-line flex items-center p-3 gap-3"><button className="flex flex-1 gap-3 items-center text-left min-w-0" onClick={() => { act.readNotes(me!); if (last.offerId && nav.stack.at(-1)?.id !== last.offerId) open({ type: 'offer', id: last.offerId }) }}><span className="size-11 rounded-xl bg-blue text-white grid place-items-center shrink-0"><Bell size={21} /></span><span className="min-w-0"><b className="block leading-tight">{last.title}</b><span className="text-[15px] text-soft leading-snug block">{last.text}</span></span></button><button aria-label="Dismiss notification" className="size-9 grid place-items-center rounded-full hover:bg-mist shrink-0" onClick={() => act.readNotes(me!)}><X size={18} /></button></div>}
    {toast && <Toast key={toast.id} t={toast.text} />}
  </div>
}
const Toast = ({ t }: { t: string }) => <div role="status" className="a-fade absolute z-50 bottom-24 left-1/2 -translate-x-1/2 bg-ink text-white rounded-full pl-3 pr-4 py-2.5 font-semibold text-[15px] flex items-center gap-2 whitespace-nowrap shadow-lg"><Check size={18} className="text-[#7FE3DC]" strokeWidth={3} />{t}</div>

function Accounts({ done, dark }: { done?: () => void; dark?: boolean }) {
  const { db, persona, setPersona } = useApp(), me = db.nurses.find(n => n.id === db.meId)
  const l: [Persona, { name: string; photo?: string }, string, string | null][] = [['nurse', me ?? { name: 'New nurse' }, me ? `Nurse, ${me.role}` : 'Nurse, not signed up yet', db.meId], ['facility', { name: FACILITY.name }, 'Facility', 'facility'], ['admin', { name: 'ShiftBridge operations' }, 'Administrator', 'admin']]
  return <div className="space-y-2">{l.map(([p, who, sub, id]) => { const u = db.notes.filter(n => n.to === id && !n.read).length; return <button key={p} aria-pressed={p === persona} onClick={() => { setPersona(p); done?.() }} className={cx('w-full flex items-center gap-3 rounded-2xl p-3 text-left transition border', dark ? p === persona ? 'bg-white text-ink border-white' : 'border-white/20 text-white hover:bg-white/10' : p === persona ? 'border-blue bg-bluewash' : 'border-line hover:bg-mist')}><Avatar n={who} size={44} /><span className="flex-1 min-w-0"><b className="block truncate">{who.name}</b><span className="block text-[15px] opacity-75">{sub}</span></span>{u > 0 && p !== persona && <span aria-label={`${u} new`} className="bg-[#D92D20] text-white text-[13px] font-bold min-w-6 h-6 rounded-full grid place-items-center">{u}</span>}</button> })}</div>
}
function Shell() {
  const { db, persona, reset, run } = useApp(), [sw, setSw] = useState(false), me = db.nurses.find(n => n.id === db.meId)
  const rs = (c: string) => <button onClick={() => { reset(); setSw(false) }} className={cx('inline-flex items-center gap-2 font-semibold min-h-11', c)}><RotateCcw size={17} />Reset demo</button>
  return <div className="h-full md:bg-ink md:flex md:items-center md:justify-center md:gap-16 md:px-10">
    <aside className="hidden md:block w-[340px] text-white"><Logo light /><p className="font-display font-bold text-[34px] leading-[1.1] mt-8 mb-9 tracking-tight">Verified nurses for the shifts you need to fill.</p><p className="mb-3 text-white/75">View the app as</p><Accounts dark /><div className="mt-5">{rs('text-white/80 hover:text-white')}</div></aside>
    <div id="frame" className="relative h-full md:h-[min(844px,calc(100vh-32px))] md:w-[400px] md:rounded-[44px] md:ring-[9px] md:ring-[#061a2b] overflow-hidden bg-white flex flex-col isolate">
      <button onClick={() => setSw(true)} className="md:hidden shrink-0 h-11 bg-ink text-white px-4 flex items-center justify-between text-[15px] font-semibold"><span>{persona === 'nurse' ? me?.name ?? 'New nurse' : persona === 'facility' ? FACILITY.short : 'Operations'}</span><span className="inline-flex items-center gap-1.5 text-white/85">Switch account<ChevronsUpDown size={16} /></span></button>
      <div key={run} className="flex-1 min-h-0 relative"><Phone /></div>
      {sw && <Sheet title="Switch account" close={() => setSw(false)}><Accounts done={() => setSw(false)} /><div className="mt-3">{rs('text-soft')}</div></Sheet>}</div></div>
}
class Recover extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() {
    return this.state.bad ? <div className="h-full grid place-content-center gap-4 p-6 text-center"><h1 className="text-2xl">This screen stopped working</h1><p className="text-soft">Reload to continue. Your shifts and offers are saved.</p><button className="rounded-2xl bg-blue text-white font-semibold min-h-12 px-6" onClick={() => location.reload()}>Reload</button></div> : this.props.children
  }
}
export const App = () => <Recover><Provider><Shell /></Provider></Recover>
