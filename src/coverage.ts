import type { DB, Need, Offer, Req, Role } from './types.ts'
import { day } from './util.ts'
import { rank } from './match.ts'

const FILLED = ['confirmed', 'completed'], AWAITING = ['pending', 'accepted']
export type Coverage = { need: Need; offers: Offer[]; filled: number; awaiting: number; open: number }
export type Totals = { needed: number; filled: number; awaiting: number; open: number }

const roleOf = (db: DB, nurseId: string) => db.nurses.find(n => n.id === nurseId)?.role
export const needFor = (db: DB, o: { nurseId: string; date: string; start: number; end: number }) =>
  db.needs.find(n => n.date === o.date && n.start === o.start && n.end === o.end && n.role === roleOf(db, o.nurseId))

/** An offer fills a need when the date, hours, and license match. */
export function cover(db: DB, need: Need): Coverage {
  const offers = db.offers.filter(o => !o.place && o.date === need.date && o.start === need.start && o.end === need.end && roleOf(db, o.nurseId) === need.role && [...FILLED, ...AWAITING].includes(o.status))
    .sort((a, b) => Number(AWAITING.includes(a.status)) - Number(AWAITING.includes(b.status)))
  const filled = Math.min(need.count, offers.filter(o => FILLED.includes(o.status)).length)
  const awaiting = Math.min(need.count - filled, offers.filter(o => AWAITING.includes(o.status)).length)
  return { need, offers, filled, awaiting, open: need.count - filled - awaiting }
}
export const total = (l: Coverage[]): Totals => l.reduce((t, c) => ({ needed: t.needed + c.need.count, filled: t.filled + c.filled, awaiting: t.awaiting + c.awaiting, open: t.open + c.open }), { needed: 0, filled: 0, awaiting: 0, open: 0 })
export const week = (offset: number) => Array.from({ length: 7 }, (_, i) => day(offset * 7 + i))
export const coverDays = (db: DB, dates: string[]) => db.needs.filter(n => dates.includes(n.date)).map(n => cover(db, n)).sort((a, b) => a.need.date.localeCompare(b.need.date) || a.need.start - b.need.start || ROLES.indexOf(a.need.role) - ROLES.indexOf(b.need.role))
export const ROLES: Role[] = ['RN', 'LPN', 'CNA']
export const needReq = (n: Need): Req => ({ role: n.role, date: n.date, start: n.start, end: n.end, certs: [] })
export const availableFor = (db: DB, n: Need) => rank(db.nurses, needReq(n), db.offers).filter(m => !m.misses.length).length
/** Makes sure that every offer belongs to a need, so that totals always add up. */
export function ensureNeed(db: DB, o: Offer, id: string) {
  const n = needFor(db, o), role = roleOf(db, o.nurseId)
  if (!n) { if (role) db.needs.push({ id, date: o.date, start: o.start, end: o.end, role, count: 1, unit: o.unit }) } else if (cover(db, n).open < 1) n.count++
}
