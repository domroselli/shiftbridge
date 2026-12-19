import test from 'node:test'
import assert from 'node:assert/strict'
import { seed, MAYA_DEMO } from './data.ts'
import { evaluate, isFree, parseRequest, rank } from './match.ts'
import { day } from './util.ts'
import type { Nurse } from './types.ts'

const now = new Date(2026, 11, 19) // a Saturday
const maya = (): Nurse => ({ ...MAYA_DEMO, id: 'me', miles: 4, skills: [], availability: { [day(1)]: { start: 7, end: 19 } }, availableNow: false, status: 'verified', creds: [], history: [], reviews: [], shiftsDone: 0 })
const ASK = 'I need an RN with at least three years of geriatric experience tomorrow from 7 AM to 7 PM within 15 miles for under $55 an hour.'

test('parses the demo request', () => assert.deepEqual(parseRequest(ASK, now), { role: 'RN', minYears: 3, specialty: 'Geriatrics', certs: [], date: '2026-12-20', start: 7, end: 19, maxMiles: 15, maxRate: 55 }))
test('parses other phrasing', () => {
  const a = parseRequest('LPN monday 7p-7a, wound care, max $40/hr, BLS', now)
  assert.deepEqual([a.role, a.date, a.start, a.end, a.specialty, a.maxRate, a.certs], ['LPN', '2026-12-21', 19, 31, 'Wound care', 40, ['BLS']])
  const b = parseRequest('CNA needed now, 7 to 3 pm, under 10 miles', now)
  assert.deepEqual([b.role, b.now, b.date, b.start, b.end, b.maxMiles, b.maxRate], ['CNA', true, '2026-12-19', 7, 15, 10, undefined])
  assert.equal(parseRequest('RN December 24 day shift', now).date, '2026-12-24')
  assert.deepEqual(parseRequest('hello', now).certs, [])
})
test('demo request ranks Maya first with several exact matches', () => {
  const db = seed(); db.nurses.push(maya())
  const r = rank(db.nurses, parseRequest(ASK), db.offers), exact = r.filter(m => !m.misses.length)
  console.log(r.map(m => `${m.nurse.name} ${m.score} ${m.misses}`).join('\n'))
  assert.equal(r[0].nurse.id, 'me'); assert.ok(exact.length >= 3); assert.ok(!r.some(m => m.nurse.id === 'tomas'))
})
test('accepted shifts block overlaps, including overnight', () => {
  const n = maya(); n.availability[day(2)] = { start: 3, end: 15 }
  const o = { ...seed().offers[0], nurseId: 'me', date: day(1), start: 19, end: 31 }
  assert.equal(isFree(n, [o], day(2), 3, 15), false); assert.equal(isFree(n, [o], day(1), 7, 19), true)
  assert.equal(evaluate(n, { certs: [] }, []).score, null)
})
test('coverage follows offer status and every offer has a need', async () => {
  const { coverDays, ensureNeed, needFor, total, week } = await import('./coverage.ts')
  const db = seed(); db.nurses.push(maya())
  const t = () => total(coverDays(db, week(0))), a = t()
  console.log(a, total(coverDays(db, week(1))))
  assert.equal(a.filled + a.awaiting + a.open, a.needed)
  for (const o of db.offers.filter(o => o.date >= day(0))) assert.ok(needFor(db, o), o.id)
  const o = { ...db.offers[0], id: 'x', nurseId: 'me', date: day(1), start: 7, end: 19, status: 'pending' as const }
  ensureNeed(db, o, 'n'); db.offers.push(o); assert.deepEqual([t().needed, t().awaiting, t().open], [a.needed, a.awaiting + 1, a.open - 1])
  db.offers.at(-1)!.status = 'confirmed'; assert.equal(t().filled, a.filled + 1)
  db.offers.at(-1)!.status = 'cancelled'; assert.deepEqual(t(), a)
  const extra = { ...o, id: 'y', start: 9, end: 17 }; ensureNeed(db, extra, 'n2'); db.offers.push(extra); assert.equal(t().needed, a.needed + 1)
})
test('shifts at other facilities stay off the Cedar Grove schedule but keep the nurse booked', async () => {
  const { coverDays, total, week } = await import('./coverage.ts'), { mayaShifts } = await import('./data.ts')
  const db = seed(); db.nurses.push(maya())
  const t = () => total([...coverDays(db, week(0)), ...coverDays(db, week(1))]), a = t()
  db.offers.push(...mayaShifts()); assert.deepEqual(t(), a)
  assert.equal(isFree(db.nurses.at(-1)!, db.offers, day(1), 7, 19), true)
  const n = maya(); n.availability[day(5)] = { start: 7, end: 19 }; assert.equal(isFree(n, db.offers, day(5)), false)
})
