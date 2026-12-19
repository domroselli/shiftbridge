import type { Nurse, Offer, Req } from './types.ts'
import { day, dayNum, hr, iso, niceDay } from './util.ts'

export const SPECIALTIES = ['Geriatrics', 'Memory care', 'Wound care', 'Rehab', 'Hospice', 'Home health', 'Respiratory', 'ICU', 'Med-surg', 'Pediatrics']
export const CERTS = ['BLS', 'ACLS', 'PALS', 'WCC']
const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }
const SPEC: [RegExp, string][] = [
  [/geriatric|elder|senior care|older adult/, 'Geriatrics'], [/memory care|dementia|alzheimer/, 'Memory care'], [/wound/, 'Wound care'],
  [/rehab/, 'Rehab'], [/hospice|palliative|end.of.life/, 'Hospice'], [/home (health|care)|private duty/, 'Home health'],
  [/respiratory|ventilator|\bvent\b|trach/, 'Respiratory'], [/\bicu\b|critical care|intensive care/, 'ICU'], [/med.?surg/, 'Med-surg'], [/pediatric|\bpeds\b|child/, 'Pediatrics'],
]
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const to24 = (h: number, p?: string) => p ? (h % 12) + (p[0] === 'p' ? 12 : 0) : h

/** Rule-based stand-in for a language model: turns a staffing request into filters. */
export function parseRequest(text: string, today = new Date()): Req {
  const t = text.toLowerCase().replace(/[–—]/g, '-').replace(/\b([ap])\.m\.?/g, '$1m').replace(/\bnoon\b/g, '12 pm').replace(/\bmidnight\b/g, '12 am')
  const r: Req = { certs: [] }
  if (/\brns?\b|registered nurse/.test(t)) r.role = 'RN'
  else if (/\b(lpn|lvn)s?\b|(practical|vocational) nurse/.test(t)) r.role = 'LPN'
  else if (/\bcnas?\b|nurs(e|ing) (aide|assistant)/.test(t)) r.role = 'CNA'
  const y = t.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*\+?\s*(?:or more\s*)?(?:years?|yrs?)/)
  if (y) r.minYears = WORDS[y[1]] ?? Number(y[1])
  r.specialty = SPEC.find(([re]) => re.test(t))?.[1]
  r.certs = CERTS.filter(c => new RegExp(`\\b${c.toLowerCase()}\\b`).test(t))

  if (/\b(right now|asap|immediately|urgent(ly)?)\b|\bneeded? now\b|available now/.test(t)) r.now = true
  const md = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})\b/)
  const wd = DAYS.findIndex(d => new RegExp(`\\b${d}\\b`).test(t))
  if (/day after tomorrow/.test(t)) r.date = day(2, today)
  else if (/tomorrow/.test(t)) r.date = day(1, today)
  else if (/today|tonight/.test(t)) r.date = day(0, today)
  else if (md) {
    const d = new Date(today.getFullYear(), MONTHS.indexOf(md[1]), Number(md[2]))
    if (iso(d) < iso(today)) d.setFullYear(d.getFullYear() + 1)
    r.date = iso(d)
  } else if (wd >= 0) r.date = day((wd - today.getDay() + 7) % 7 || 7, today)
  else if (r.now) r.date = day(0, today)

  const tm = t.match(/\b(\d{1,2})(?::00)?\s*(am?|pm?)?\s*(?:to|-|until|till)\s*(\d{1,2})(?::00)?\s*(am?|pm?)\b/)
  if (tm) {
    const e = to24(Number(tm[3]), tm[4])
    let s = to24(Number(tm[1]), tm[2] ?? tm[4])
    if (!tm[2] && s >= e) s = to24(Number(tm[1]), tm[4][0] === 'p' ? 'am' : 'pm')
    r.start = s; r.end = e > s ? e : e + 24
  } else if (/night shift|overnight|tonight/.test(t)) { r.start = 19; r.end = 31 }
  else if (/evening shift/.test(t)) { r.start = 15; r.end = 23 }
  else if (/day shift/.test(t)) { r.start = 7; r.end = 19 }

  const mi = t.match(/(\d+)[\s-]*(?:mi\b|miles?)/)
  if (mi) r.maxMiles = Number(mi[1])
  const money = [...t.matchAll(/\$\s*(\d+)/g)].map(m => Number(m[1]))
  const bare = t.match(/(\d+)\s*(?:dollars|(?:an|per|\/)\s*h(?:ou)?r)/)
  if (money.length) r.maxRate = Math.max(...money)
  else if (bare) r.maxRate = Number(bare[1])
  return r
}

const ACTIVE = ['accepted', 'confirmed']
export function isBooked(nurseId: string, offers: Offer[], date: string, start: number, end: number) {
  const a = dayNum(date) * 24
  return offers.some(o => {
    if (o.nurseId !== nurseId || !ACTIVE.includes(o.status)) return false
    const b = dayNum(o.date) * 24
    return a + start < b + o.end && b + o.start < a + end
  })
}
export function isFree(n: Nurse, offers: Offer[], date: string, start?: number, end?: number) {
  const w = n.availability[date] ?? (n.availableNow && date === day(0) ? { start: 0, end: 36 } : undefined)
  if (!w) return false
  const s = start ?? w.start, e = end ?? w.end
  return w.start <= s && w.end >= e && !isBooked(n.id, offers, date, s, e)
}
export const rating = (n: Nurse) => n.reviews.length ? n.reviews.reduce((a, r) => a + r.stars, 0) / n.reviews.length : null

export type Part = { key: string; ok: boolean; pts: number; max: number; text: string }
export type Match = { nurse: Nurse; score: number | null; parts: Part[]; misses: string[] }
/** Weighted score over only the criteria that the facility specified. */
export function evaluate(n: Nurse, q: Req, offers: Offer[]): Match {
  const parts: Part[] = []
  const add = (key: string, max: number, fit: number, ok: boolean, text: string) => parts.push({ key, max, pts: Math.max(0, fit) * max, ok, text })
  if (q.date) {
    const ok = isFree(n, offers, q.date, q.start, q.end)
    const what = q.start !== undefined ? 'these hours' : 'this date'
    add('Availability', 30, ok ? 1 : 0, ok, ok ? `Available for ${what}` : `Not available for ${what}`)
  }
  if (q.now) add('Urgent', 15, n.availableNow ? 1 : 0, n.availableNow, n.availableNow ? 'Available now' : 'Not marked available now')
  if (q.role || q.certs.length) {
    const missing = q.certs.filter(c => !n.creds.some(x => x.name.includes(c) && x.status !== 'issue'))
    const roleOk = !q.role || n.role === q.role
    const expiring = n.creds.some(c => c.status === 'expiring')
    const ok = roleOk && !missing.length
    add('Credentials', 20, ok ? (expiring ? .8 : 1) : roleOk ? .4 : 0, ok, !roleOk ? `${n.role}, not ${q.role}` : missing.length ? `Missing ${missing.join(', ')}` : expiring ? `${n.role} verified, one credential expires soon` : `${n.role} credentials verified`)
  }
  if (q.minYears !== undefined || q.specialty) {
    const min = q.minYears ?? 0
    const spec = !q.specialty || n.specialties.includes(q.specialty), yrs = n.years >= min
    const label = `${n.years} years${q.specialty && spec ? `, ${q.specialty.toLowerCase()}` : ''}`
    add('Experience', 20, (spec ? 1 : .3) * (yrs ? Math.min(1, .82 + .04 * (n.years - min)) : .5 * n.years / min), spec && yrs, !spec ? `No ${q.specialty!.toLowerCase()} background` : yrs ? label : `${n.years} years, needs ${min}`)
  }
  if (q.maxMiles !== undefined) {
    const ok = n.miles <= q.maxMiles && n.miles <= n.radius
    add('Location', 15, ok ? 1 - .5 * n.miles / Math.max(1, q.maxMiles) : .2, ok, n.miles > n.radius ? `Travels only ${n.radius} miles` : `${n.miles} miles away`)
  }
  if (q.maxRate !== undefined) {
    const ok = n.rateMin <= q.maxRate
    add('Rate', 15, !ok ? 0 : n.rateMax <= q.maxRate ? 1 : .7, ok, ok ? `$${n.rateMin}-$${n.rateMax} an hour` : `Starts at $${n.rateMin} an hour`)
  }
  if (q.minRating) {
    const r = rating(n), ok = r !== null && r >= q.minRating
    add('Rating', 10, ok ? r! / 5 : 0, ok, r === null ? 'No reviews yet' : `Rated ${r.toFixed(1)}`)
  }
  const max = parts.reduce((a, p) => a + p.max, 0)
  return { nurse: n, score: max ? Math.round(100 * parts.reduce((a, p) => a + p.pts, 0) / max) : null, parts, misses: parts.filter(p => !p.ok).map(p => p.text) }
}
export const rank = (nurses: Nurse[], q: Req, offers: Offer[]) =>
  nurses.filter(n => n.status === 'verified').map(n => evaluate(n, q, offers)).sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.nurse.miles - b.nurse.miles)

export function describe(q: Req): { key: keyof Req; text: string }[] {
  const out: { key: keyof Req; text: string }[] = []
  if (q.role) out.push({ key: 'role', text: q.role })
  if (q.specialty) out.push({ key: 'specialty', text: q.specialty })
  if (q.minYears !== undefined) out.push({ key: 'minYears', text: `${q.minYears}+ years` })
  if (q.date) out.push({ key: 'date', text: niceDay(q.date) })
  if (q.start !== undefined && q.end !== undefined) out.push({ key: 'start', text: `${hr(q.start)} to ${hr(q.end)}` })
  if (q.maxMiles !== undefined) out.push({ key: 'maxMiles', text: `Within ${q.maxMiles} miles` })
  if (q.maxRate !== undefined) out.push({ key: 'maxRate', text: `Up to $${q.maxRate}` })
  if (q.certs.length) out.push({ key: 'certs', text: q.certs.join(', ') })
  if (q.now) out.push({ key: 'now', text: 'Available now' })
  if (q.minRating) out.push({ key: 'minRating', text: `${q.minRating}+ stars` })
  return out
}
