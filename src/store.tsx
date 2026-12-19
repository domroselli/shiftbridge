import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { DB, Offer, Req } from './types.ts'
import { FACILITY, seed, seedWithShift } from './data.ts'
import { day, niceDay, uid } from './util.ts'
import { isBooked } from './match.ts'
import { ensureNeed, needFor } from './coverage.ts'

export type Persona = 'nurse' | 'facility' | 'admin'
export type Screen = { type: 'nurse' | 'offer' | 'chat'; id: string }
export type Nav = { tab: string; stack: Screen[] }
const KEY = 'shiftbridge-v2'
const load = (): DB => {
  if (new URLSearchParams(location.search).get('preview') === 'shift') {
    history.replaceState(null, '', location.pathname); sessionStorage.setItem('sb-persona', 'nurse')
    return seedWithShift()
  }
  try { const d = JSON.parse(localStorage.getItem(KEY)!) as DB; if (d?.seeded === day(0)) return d } catch { /* reseed */ }
  return seed()
}
const HOME: Record<Persona, Nav> = { nurse: { tab: 'home', stack: [] }, facility: { tab: 'home', stack: [] }, admin: { tab: 'home', stack: [] } }
export type Find = { q: string; req: Req; savedOnly: boolean; searched: boolean }
const FIND: Find = { q: '', req: { certs: [] }, savedOnly: false, searched: false }

function useStore() {
  const [db, setDb] = useState<DB>(load)
  const [persona, setPersonaRaw] = useState<Persona>(() => sessionStorage.getItem('sb-persona') === 'facility' ? 'facility' : 'nurse')
  const [navs, setNavs] = useState(HOME)
  const [find, setFind] = useState<Find>(FIND)
  const [desktop, setDesktopRaw] = useState(() => sessionStorage.getItem('sb-view') !== 'phone')
  const [big, setBig] = useState(() => matchMedia('(min-width: 1024px)').matches)
  useEffect(() => { const m = matchMedia('(min-width: 1024px)'), f = () => setBig(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  const setDesktop = (b: boolean) => { sessionStorage.setItem('sb-view', b ? 'desktop' : 'phone'); setDesktopRaw(b) }
  const [toast, setToast] = useState<{ id: string; text: string } | null>(null)
  const [run, setRun] = useState(0)

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* storage full: keep going in memory */ } }, [db])
  // A second browser window on the same machine stays in step.
  useEffect(() => {
    const f = (e: StorageEvent) => { if (e.key === KEY && e.newValue) setDb(JSON.parse(e.newValue)) }
    addEventListener('storage', f); return () => removeEventListener('storage', f)
  }, [])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t) }, [toast])

  const update = useCallback((fn: (d: DB) => void) => setDb(d => { const c = structuredClone(d); fn(c); return c }), [])
  const say = useCallback((text: string) => setToast({ id: uid(), text }), [])
  const setPersona = (p: Persona) => { sessionStorage.setItem('sb-persona', p); setPersonaRaw(p); setToast(null) }
  const setNav = (p: Persona, f: (n: Nav) => Nav) => setNavs(s => ({ ...s, [p]: f(s[p]) }))
  const closeAll = () => setNav(persona, n => ({ ...n, stack: [] }))
  const tab = (t: string) => setNav(persona, () => ({ tab: t, stack: [] }))
  const open = (s: Screen) => setNav(persona, n => ({ ...n, stack: [...n.stack, s] }))
  const back = () => setNav(persona, n => ({ ...n, stack: n.stack.slice(0, -1) }))
  const reset = () => { setDb(seed()); setNavs(HOME); setFind(FIND); setPersona('nurse'); setRun(r => r + 1) }

  const note = (d: DB, to: string, title: string, text: string, offerId?: string) => d.notes.push({ id: uid(), to, title, text, offerId, read: false })
  const first = (d: DB, id: string) => d.nurses.find(n => n.id === id)!.name.split(' ')[0]
  const act = {
    sendOffer: (o: Omit<Offer, 'id' | 'status' | 'steps'>) => update(d => {
      const id = uid(), h = o.end - o.start
      const offer: Offer = { ...o, unit: needFor(d, o)?.unit ?? o.unit, id, status: 'pending', steps: 0 }
      ensureNeed(d, offer, uid()); d.offers.push(offer)
      if (o.note.trim()) d.msgs.push({ id: uid(), nurseId: o.nurseId, from: 'facility', text: o.note.trim(), at: Date.now() })
      note(d, o.nurseId, `${o.urgent ? 'Urgent offer' : 'New offer'} from ${FACILITY.short}`, `${h}-hour shift worth $${(h * o.rate).toLocaleString()}. ${niceDay(o.date)}.`, id)
    }),
    accept: (id: string) => update(d => {
      const o = d.offers.find(x => x.id === id)!
      if (o.status !== 'pending' || isBooked(o.nurseId, d.offers, o.date, o.start, o.end)) return
      o.status = 'accepted'
      note(d, 'facility', `${first(d, o.nurseId)} accepted your offer`, `${niceDay(o.date)}. Onboarding is in progress.`, id)
    }),
    decline: (id: string) => update(d => {
      const o = d.offers.find(x => x.id === id)!; if (o.status !== 'pending') return
      o.status = 'declined'; note(d, 'facility', `${first(d, o.nurseId)} declined your offer`, `${niceDay(o.date)}. Other nurses may be available.`, id)
    }),
    step: (id: string) => update(d => {
      const o = d.offers.find(x => x.id === id)!; if (o.status !== 'accepted') return
      o.steps++
      if (o.steps >= 4) { o.steps = 4; o.status = 'confirmed'; note(d, 'facility', 'Shift confirmed', `${first(d, o.nurseId)} finished onboarding for ${niceDay(o.date)}.`, id) }
    }),
    cancel: (id: string, by: 'nurse' | 'facility') => update(d => {
      const o = d.offers.find(x => x.id === id)!, was = o.status; o.status = 'cancelled'
      const who = by === 'nurse' ? d.nurses.find(n => n.id === o.nurseId)!.name : FACILITY.name
      if (!o.place) note(d, by === 'nurse' ? 'facility' : o.nurseId, was === 'pending' ? 'Offer withdrawn' : 'Shift canceled', `${who} canceled ${niceDay(o.date)}.`, id)
      if (was !== 'pending') d.reports.unshift({ id: uid(), kind: 'Cancellation', title: `${who} canceled a shift`, text: `${niceDay(o.date)}, ${o.unit}.`, open: true })
    }),
    complete: (id: string) => update(d => {
      const o = d.offers.find(x => x.id === id)!; o.status = 'completed'; d.nurses.find(n => n.id === o.nurseId)!.shiftsDone++
      note(d, o.nurseId, 'Shift completed', `${FACILITY.short} marked your shift as completed.`, id)
    }),
    noShow: (id: string) => update(d => {
      const o = d.offers.find(x => x.id === id)!; o.status = 'noshow'
      d.reports.unshift({ id: uid(), kind: 'No-show', title: `${d.nurses.find(n => n.id === o.nurseId)!.name} reported as a no-show`, text: `${niceDay(o.date)}, reported by ${FACILITY.name}.`, open: true })
    }),
    review: (id: string, stars: number, text: string) => update(d => {
      const o = d.offers.find(x => x.id === id)!; o.reviewed = true
      d.nurses.find(n => n.id === o.nurseId)!.reviews.unshift({ by: FACILITY.name, stars, text, when: 'Today' })
      note(d, o.nurseId, `${FACILITY.short} left you a review`, `${stars} out of 5 stars.`)
    }),
    message: (nurseId: string, from: 'nurse' | 'facility', text: string) => update(d => {
      d.msgs.push({ id: uid(), nurseId, from, text, at: Date.now() })
    }),
    readNotes: (to: string) => update(d => d.notes.forEach(n => { if (n.to === to) n.read = true })),
    save: (id: string) => update(d => { d.saved = d.saved.includes(id) ? d.saved.filter(x => x !== id) : [...d.saved, id] }),
  }
  return { db, update, act, persona, setPersona, nav: navs[persona], tab, open, back, closeAll, find, setFind, toast, say, reset, run, desktop, setDesktop, wide: desktop && big && persona === 'facility' }
}
const Ctx = createContext<ReturnType<typeof useStore> | null>(null)
export const Provider = ({ children }: { children: ReactNode }) => <Ctx.Provider value={useStore()}>{children}</Ctx.Provider>
export const useApp = () => useContext(Ctx)!
