import { Component, useState, type ReactNode } from 'react'
import { Bell, BriefcaseMedical, CalendarDays, Check, ChevronsUpDown, CircleUserRound, Flag, House, MessageCircle, Monitor, RotateCcw, Search, Smartphone, Users, X, type LucideIcon } from 'lucide-react'
import { Provider, useApp, type Persona } from './store.tsx'
import { Avatar, cx, Logo, Sheet } from './ui.tsx'
import { Chat, Threads } from './shared.tsx'
import { NurseCalendar, NurseHome, NurseProfile, NurseShifts, OfferScreen, SignUp } from './nurse.tsx'
import { FacilityHome } from './dashboard.tsx'
import { FacilityOffer, FacilityShifts, Find, NurseScreen } from './facility.tsx'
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
  const { db, persona, nav, tab, open, act, toast, wide } = useApp(), top = nav.stack.at(-1), me = persona === 'nurse' ? db.meId : persona
  if (persona === 'nurse' && !db.meId) return <><SignUp />{toast && <Toast key={toast.id} t={toast.text} />}</>
  const unread = db.notes.filter(n => n.to === me && !n.read), last = unread.at(-1), offers = db.offers.filter(o => o.nurseId === db.meId && o.status === 'pending').length
  const view = VIEWS[`${persona}/${nav.tab}`](), detail = top && (top.type === 'chat' ? <Chat nurseId={top.id} as={persona as 'nurse'} /> : top.type === 'nurse' ? (persona === 'admin' ? <AdminNurse id={top.id} /> : <NurseScreen id={top.id} />) : persona === 'nurse' ? <OfferScreen id={top.id} /> : <FacilityOffer id={top.id} />), key = top && nav.stack.length + top.type + top.id
  const tabs = TABS[persona].map(([k, l, I]) => <button key={k} onClick={() => tab(k)} aria-current={nav.tab === k ? 'page' : undefined} className={cx('relative flex font-semibold rounded-xl transition', wide ? 'items-center gap-3 px-3.5 min-h-11 hover:bg-mist' : 'flex-1 min-h-13 flex-col items-center justify-center gap-0.5 text-[12px]', nav.tab === k ? cx('text-blue', wide && 'bg-bluewash') : 'text-soft')}><I size={wide ? 20 : 23} strokeWidth={nav.tab === k ? 2.5 : 2} />{l}{persona === 'nurse' && k === 'shifts' && offers > 0 && <span className="absolute top-0.5 left-1/2 ml-1.5 bg-red text-white text-[11px] min-w-5 h-5 rounded-full grid place-items-center">{offers}</span>}</button>)
  return <div className={cx('h-full flex', !wide && 'flex-col')}>
    {wide && <nav aria-label="Main" className="w-[216px] shrink-0 bg-white border-r border-line p-4 flex flex-col gap-1"><div className="flex items-center gap-2.5 px-1 pb-4 mb-2 border-b border-line"><Avatar n={{ name: FACILITY.name }} size={38} /><span className="min-w-0"><b className="block truncate">{FACILITY.short}</b><span className="block text-[13px] text-soft">{FACILITY.city}</span></span></div>{tabs}</nav>}
    <main className={cx('flex-1 min-h-0 min-w-0 relative', wide && 'flex')}><div key={persona + nav.tab} className={cx('overflow-y-auto bg-mist a-fade', wide ? 'flex-1 min-w-0' : 'absolute inset-0 noscroll')} inert={!!top && !wide}>{view}</div>
      {top && <div key={key} className={cx('bg-white a-screen', wide ? 'w-[440px] shrink-0 border-l border-line' : 'absolute inset-0')}>{detail}</div>}</main>
    {!top && !wide && <nav aria-label="Main" className="shrink-0 flex bg-white border-t border-line px-1 pb-[max(.4rem,env(safe-area-inset-bottom))] pt-1.5">{tabs}</nav>}
    {last && <div key={last.id} role="status" className="a-drop absolute z-50 top-3 inset-x-3 group-data-[wide=true]/frame:left-auto group-data-[wide=true]/frame:w-[400px] rounded-[22px] bg-white shadow-[0_12px_40px_#0b294240] border border-line flex items-center p-3 gap-3"><button className="flex flex-1 gap-3 items-center text-left min-w-0" onClick={() => { act.readNotes(me!); if (last.offerId && nav.stack.at(-1)?.id !== last.offerId) open({ type: 'offer', id: last.offerId }) }}><span className="size-11 rounded-xl bg-blue text-white grid place-items-center shrink-0"><Bell size={21} /></span><span className="min-w-0"><b className="block leading-tight">{last.title}</b><span className="text-[15px] text-soft leading-snug block">{last.text}</span></span></button><button aria-label="Dismiss notification" className="size-9 grid place-items-center rounded-full hover:bg-mist shrink-0" onClick={() => act.readNotes(me!)}><X size={18} /></button></div>}
    {toast && <Toast key={toast.id} t={toast.text} />}
  </div>
}
const Toast = ({ t }: { t: string }) => <div role="status" className="a-fade absolute z-50 bottom-24 left-1/2 -translate-x-1/2 bg-ink text-white rounded-full pl-3 pr-4 py-2.5 font-semibold text-[15px] flex items-center gap-2 whitespace-nowrap shadow-lg"><Check size={18} className="text-[#7FE3DC]" strokeWidth={3} />{t}</div>

function useAccounts() {
  const { db } = useApp(), me = db.nurses.find(n => n.id === db.meId), unread = (id: string | null) => db.notes.filter(n => n.to === id && !n.read).length
  return [
    { p: 'nurse' as Persona, who: me ?? { name: 'New nurse', photo: '' }, short: me?.name ?? 'New nurse', sub: me ? `Nurse, ${me.role}` : 'Nurse, not signed up yet', unread: unread(db.meId) },
    { p: 'facility' as Persona, who: { name: FACILITY.name, photo: '' }, short: FACILITY.short, sub: 'Facility', unread: unread('facility') },
    // Hidden for now. To restore the operations account, uncomment this line and allow 'admin' in store.tsx.
    // { p: 'admin' as Persona, who: { name: 'ShiftBridge Operations', photo: '' }, short: 'Operations', sub: 'Administrator', unread: 0 },
  ]
}
const Count = ({ n }: { n: number }) => <span aria-label={`${n} new`} className="bg-[#D92D20] text-white text-[13px] font-bold min-w-6 h-6 rounded-full grid place-items-center">{n}</span>
function Shell() {
  const { persona, setPersona, reset, run, wide, desktop, setDesktop } = useApp(), [sw, setSw] = useState(false), accounts = useAccounts(), cur = accounts.find(a => a.p === persona)!
  return <div className="h-full flex flex-col md:bg-ink">
    <header className="hidden md:flex shrink-0 h-16 items-center gap-3 px-5 text-white"><Logo light />
      <div className="flex gap-1.5 mx-auto" role="group" aria-label="View the app as">{accounts.map(a => <button key={a.p} aria-pressed={a.p === persona} onClick={() => setPersona(a.p)} className={cx('flex items-center gap-2 rounded-full pl-1.5 pr-4 min-h-11 font-semibold text-[15px] transition', a.p === persona ? 'bg-white text-ink' : 'text-white/85 hover:bg-white/10')}><Avatar n={a.who} size={32} />{a.short}{a.unread > 0 && a.p !== persona && <Count n={a.unread} />}</button>)}</div>
      {persona === 'facility' && <div className="hidden lg:flex rounded-full bg-white/10 p-1" role="group" aria-label="Screen size">{([[false, 'Phone', Smartphone], [true, 'Desktop', Monitor]] as const).map(([v, l, I]) => <button key={l} aria-pressed={desktop === v} onClick={() => setDesktop(v)} className={cx('inline-flex items-center gap-1.5 rounded-full px-3 min-h-9 text-[15px] font-semibold', desktop === v ? 'bg-white text-ink' : 'text-white/85')}><I size={16} />{l}</button>)}</div>}
      <button onClick={reset} aria-label="Reset demo" className="inline-flex items-center gap-2 font-semibold text-[15px] min-h-11 px-2 text-white/85 hover:text-white"><RotateCcw size={16} /><span className="hidden lg:inline">Reset demo</span></button></header>
    <div className={cx('flex-1 min-h-0', wide ? 'px-4 pb-4' : 'md:grid md:place-items-center md:pb-4')}>
      <div id="frame" data-wide={wide} className={cx('group/frame relative h-full overflow-clip bg-white flex flex-col isolate', wide ? 'rounded-2xl' : 'md:h-[min(844px,calc(100vh-98px))] md:w-[400px] md:rounded-[44px] md:ring-[9px] md:ring-[#061a2b]')}>
        <button onClick={() => setSw(true)} className="md:hidden shrink-0 h-11 bg-ink text-white px-4 flex items-center justify-between text-[15px] font-semibold"><span>{cur.short}</span><span className="inline-flex items-center gap-1.5 text-white/85">Switch account<ChevronsUpDown size={16} /></span></button>
        <div key={run} className="flex-1 min-h-0 relative"><Phone /></div>
        {sw && <Sheet title="Switch account" close={() => setSw(false)}><div className="space-y-2">{accounts.map(a => <button key={a.p} aria-pressed={a.p === persona} onClick={() => { setPersona(a.p); setSw(false) }} className={cx('w-full flex items-center gap-3 rounded-2xl p-3 text-left transition border', a.p === persona ? 'border-blue bg-bluewash' : 'border-line hover:bg-mist')}><Avatar n={a.who} size={44} /><span className="flex-1 min-w-0"><b className="block truncate">{a.who.name}</b><span className="block text-[15px] text-soft">{a.sub}</span></span>{a.unread > 0 && a.p !== persona && <Count n={a.unread} />}</button>)}</div><button onClick={() => { reset(); setSw(false) }} className="inline-flex items-center gap-2 font-semibold min-h-11 mt-3 text-soft"><RotateCcw size={17} />Reset demo</button></Sheet>}</div></div></div>
}
class Recover extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() {
    return this.state.bad ? <div className="h-full grid place-content-center gap-4 p-6 text-center"><h1 className="text-2xl">This screen stopped working</h1><p className="text-soft">Reload to continue. Your shifts and offers are saved.</p><button className="rounded-2xl bg-blue text-white font-semibold min-h-12 px-6" onClick={() => location.reload()}>Reload</button></div> : this.props.children
  }
}
export const App = () => <Recover><Provider><Shell /></Provider></Recover>
