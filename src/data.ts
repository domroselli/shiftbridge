import type { Cred, DB, Need, Nurse, Offer, Review, Role, Window } from './types.ts'
import { day } from './util.ts'

export const FACILITY = { name: 'Cedar Grove Skilled Nursing', short: 'Cedar Grove', city: 'Phoenix, AZ', kind: 'Skilled nursing facility', beds: 124 }
/** Other facilities that the demo nurse works at. */
export const PLACES: Record<string, { kind: string; city: string }> = {
  'Palo Verde Manor': { kind: 'Nursing home', city: 'Glendale, AZ' },
  'Copper Ridge Rehab': { kind: 'Rehabilitation center', city: 'Phoenix, AZ' },
  'Saguaro Hospice': { kind: 'Hospice center', city: 'Scottsdale, AZ' },
}
export const siteOf = (o: Offer) => ({ ...FACILITY, ...(o.place ? { name: o.place, short: o.place, ...PLACES[o.place] } : {}) })
export const CITIES: Record<string, number> = { Phoenix: 4, Tempe: 8, Scottsdale: 10, Glendale: 11, Mesa: 14, Chandler: 19, Surprise: 24 }
export const ONBOARDING = [
  { title: 'Review facility policies', body: 'Read the infection control, medication, and emergency procedures for Cedar Grove.', action: 'I reviewed the policies' },
  { title: 'Sign the confidentiality agreement', body: 'You agree to protect resident health information during and after your shift.', action: 'Sign agreement' },
  { title: 'Confirm your unit orientation', body: 'Arrive 15 minutes early. The charge nurse meets you at the east entrance.', action: 'Confirm orientation' },
  { title: 'Share your credentials', body: 'Cedar Grove receives a copy of your verified license and certifications.', action: 'Share credentials' },
]
const p = (f: string) => `/photos/${f}.jpg`
export const MAYA_PHOTO = p('maya')
const D: Window = { start: 7, end: 19 }, E: Window = { start: 15, end: 23 }, N: Window = { start: 19, end: 31 }
const avail = (w: Window, ...days: number[]) => Object.fromEntries(days.map(d => [day(d), w]))
const creds = (role: Role, extra: [string, number][] = [], licDays = 500): Cred[] => [
  { id: 'lic', name: `Arizona ${role} ${role === 'CNA' ? 'certificate' : 'license'}`, number: `${role}-${208000 + licDays * 7}`, file: 'license.pdf', expires: day(licDays), status: licDays < 60 ? 'expiring' : 'verified', note: licDays < 60 ? `Expires in ${licDays} days` : 'Active, no issues found' },
  ...([['BLS certification', 320], ...extra] as [string, number][]).map(([name, d], i): Cred => ({ id: 'c' + i, name, file: 'certificate.pdf', expires: day(d), status: d < 60 ? 'expiring' : 'verified', note: d < 60 ? `Expires in ${d} days` : 'Active, no issues found' })),
  { id: 'cv', name: 'Resume', file: 'resume.pdf', status: 'verified', note: 'Work history matches profile' },
]
const rv = (by: string, stars: number, text: string, when: string): Review => ({ by, stars, text, when })
type Seed = Partial<Nurse> & Pick<Nurse, 'id' | 'name' | 'role' | 'bio' | 'specialties' | 'years' | 'rateMin' | 'rateMax' | 'city' | 'miles'>
const mk = (s: Seed): Nurse => ({
  photo: p(s.id), radius: 25, skills: ['Medication administration', 'Charting', 'Patient assessment'], availability: {}, availableNow: false, status: 'verified',
  creds: creds(s.role), history: [], reviews: [], shiftsDone: 0, ...s,
})

export function seed(): DB {
  const nurses: Nurse[] = [
    mk({ id: 'denise', name: 'Denise Okafor', role: 'RN', years: 12, rateMin: 48, rateMax: 60, city: 'Scottsdale', miles: 10, specialties: ['Geriatrics', 'Wound care'], bio: 'Charge nurse with 12 years in long-term care. I keep a busy floor calm and leave clean handoff notes.', availability: avail(D, 1, 2, 5, 6), creds: creds('RN', [['ACLS certification', 210], ['WCC wound care certification', 400]]), history: [{ place: 'Sunridge Care Center', role: 'Charge nurse', years: '2018-2026' }, { place: 'Valley Rehab', role: 'Staff RN', years: '2014-2018' }], reviews: [rv('Cedar Grove Skilled Nursing', 5, 'Took charge of a short-staffed wing without missing a medication pass.', '2 weeks ago'), rv('Sunridge Care Center', 5, 'Excellent wound documentation.', 'Last month'), rv('Palo Verde Manor', 4, 'Reliable and calm with families.', '2 months ago')], shiftsDone: 41 }),
    mk({ id: 'daniel', name: 'Daniel Reyes', role: 'RN', years: 5, rateMin: 44, rateMax: 54, city: 'Glendale', miles: 11, specialties: ['Geriatrics', 'Rehab'], bio: 'Skilled nursing and post-surgical rehab RN. Comfortable with high admission days.', availability: avail(D, 1, 3, 4, 8), creds: creds('RN', [['ACLS certification', 38]]), history: [{ place: 'Copper Ridge Rehab', role: 'Staff RN', years: '2021-2026' }], reviews: [rv('Copper Ridge Rehab', 5, 'Handled four admissions in one shift.', '3 weeks ago'), rv('Palo Verde Manor', 4, 'Strong clinical skills.', 'Last month')], shiftsDone: 23 }),
    mk({ id: 'priya', name: 'Priya Nair', role: 'RN', years: 7, rateMin: 50, rateMax: 62, city: 'Tempe', miles: 8, specialties: ['ICU', 'Respiratory', 'Med-surg'], bio: 'Critical care RN who picks up long-term acute shifts. Ventilator and trach experience.', availability: avail(N, 0, 1, 2, 4), availableNow: true, creds: creds('RN', [['ACLS certification', 260], ['PALS certification', 190]]), history: [{ place: 'Desert General Hospital', role: 'ICU nurse', years: '2019-2026' }], reviews: [rv('Cactus Wren LTAC', 5, 'Best ventilator management we have had from a temp nurse.', 'Last week')], shiftsDone: 18 }),
    mk({ id: 'grace', name: 'Grace Lindholm', role: 'RN', years: 3, rateMin: 42, rateMax: 50, city: 'Mesa', miles: 14, specialties: ['Geriatrics', 'Memory care'], bio: 'Memory care RN. I am patient, observant, and good at de-escalation.', availability: avail(D, 1, 2, 3, 9), history: [{ place: 'Willow Creek Memory Care', role: 'Staff RN', years: '2023-2026' }], reviews: [rv('Willow Creek Memory Care', 5, 'Residents ask for Grace by name.', 'Last month')], shiftsDone: 9 }),
    mk({ id: 'omar', name: 'Omar Siddiqui', role: 'LPN', years: 9, rateMin: 32, rateMax: 40, city: 'Phoenix', miles: 5, specialties: ['Geriatrics', 'Wound care'], bio: 'LPN with nine years in skilled nursing. Fast, accurate medication passes.', availability: avail(D, 0, 1, 2, 3, 4), availableNow: true, history: [{ place: 'Palo Verde Manor', role: 'LPN', years: '2017-2026' }], reviews: [rv('Palo Verde Manor', 5, 'Dependable on every shift.', '2 weeks ago'), rv('Sunridge Care Center', 5, 'Great with wound care.', 'Last month')], shiftsDone: 52 }),
    mk({ id: 'elena', name: 'Elena Vasquez', role: 'CNA', years: 6, rateMin: 21, rateMax: 27, city: 'Phoenix', miles: 3, specialties: ['Geriatrics', 'Memory care', 'Home health'], skills: ['Personal care', 'Transfers', 'Vital signs', 'Spanish'], bio: 'Bilingual CNA. I treat each resident the way I would want my own family treated.', availability: avail(E, 0, 1, 2, 4, 5), availableNow: true, history: [{ place: 'Desert Bloom Home Health', role: 'CNA', years: '2020-2026' }], reviews: [rv('Cedar Grove Skilled Nursing', 5, 'Kind and tireless.', '3 weeks ago')], shiftsDone: 37 }),
    mk({ id: 'james', name: 'James Whitaker', role: 'RN', years: 9, rateMin: 58, rateMax: 72, city: 'Chandler', miles: 19, specialties: ['Hospice', 'Geriatrics', 'Home health'], bio: 'Hospice RN focused on comfort, dignity, and clear communication with families.', availability: avail(D, 1, 2, 6, 7), creds: creds('RN', [['ACLS certification', 150]]), history: [{ place: 'Saguaro Hospice', role: 'Case manager', years: '2017-2026' }], reviews: [rv('Saguaro Hospice', 5, 'Families trust James completely.', 'Last month')], shiftsDone: 30 }),
    mk({ id: 'aisha', name: 'Aisha Rahman', role: 'RN', years: 2, rateMin: 38, rateMax: 46, city: 'Tempe', miles: 7, specialties: ['Med-surg', 'Rehab'], bio: 'Med-surg RN building experience in skilled nursing. Quick to learn a new unit.', availability: avail(D, 1, 2, 3), availableNow: true, history: [{ place: 'Tempe Surgical Center', role: 'Staff RN', years: '2024-2026' }], reviews: [rv('Copper Ridge Rehab', 4, 'Eager and well prepared.', 'Last month')], shiftsDone: 6 }),
    mk({ id: 'tomas', photo: '', name: 'Tomas Rivera', role: 'LPN', years: 4, rateMin: 30, rateMax: 38, city: 'Mesa', miles: 13, specialties: ['Rehab'], bio: 'LPN with rehab and outpatient experience.', status: 'pending', creds: [{ id: 'lic', name: 'Arizona LPN license', number: 'LPN-204418', file: 'license.pdf', expires: day(410), status: 'verified', note: 'Active, no issues found' }, { id: 'c0', name: 'BLS certification', file: 'bls.pdf', expires: day(-12), status: 'issue', note: 'Expired 12 days ago' }] }),
  ]
  const o = { unit: 'East wing, skilled nursing', note: '', urgent: false, steps: 4 }
  const booked = (id: string, nurseId: string, d: number, w: Window, rate: number, status: Offer['status'] = 'confirmed', steps = 4): Offer => ({ ...o, id, nurseId, date: day(d), ...w, rate, status, steps })
  const plan: [number, Role, Window, number][] = [
    [0, 'LPN', D, 1], [0, 'CNA', E, 1], [1, 'RN', D, 1], [1, 'CNA', E, 1], [2, 'RN', D, 2], [2, 'LPN', D, 1], [3, 'RN', D, 1], [3, 'LPN', D, 1],
    [4, 'RN', D, 1], [4, 'RN', N, 1], [4, 'CNA', E, 1], [5, 'RN', D, 1], [5, 'CNA', E, 1], [6, 'RN', D, 2],
    [7, 'RN', D, 1], [8, 'RN', D, 1], [9, 'RN', D, 1], [10, 'LPN', D, 1], [12, 'RN', D, 2], [12, 'CNA', E, 1],
  ]
  const needs: Need[] = plan.map(([d, role, w, count], i) => ({ id: 'need' + i, date: day(d), ...w, role, count, unit: role === 'CNA' ? 'Memory care' : 'East wing, skilled nursing' }))
  return {
    seeded: day(0), meId: null, needs, nurses, saved: ['denise'],
    offers: [
      { ...o, id: 'o1', nurseId: 'denise', date: day(2), start: 7, end: 19, rate: 54, status: 'confirmed' },
      { ...o, id: 'o2', nurseId: 'elena', date: day(4), start: 15, end: 23, rate: 25, status: 'pending', steps: 0, unit: 'Memory care' },
      booked('b1', 'omar', 0, D, 38), booked('b2', 'elena', 0, E, 25), booked('b3', 'elena', 1, E, 25), booked('b4', 'omar', 2, D, 38),
      booked('b5', 'grace', 3, D, 48, 'accepted', 2), booked('b6', 'omar', 3, D, 38), booked('b7', 'daniel', 4, D, 52), booked('b8', 'denise', 5, D, 54),
      booked('b9', 'elena', 5, E, 25), booked('b10', 'daniel', 8, D, 52), booked('b11', 'grace', 9, D, 48, 'pending', 0),
      { ...o, id: 'o3', nurseId: 'omar', date: day(-2), start: 7, end: 19, rate: 38, status: 'completed' },
      { ...o, id: 'o4', nurseId: 'elena', date: day(-6), start: 15, end: 23, rate: 25, status: 'completed', reviewed: true, unit: 'Memory care' },
    ],
    msgs: [
      { id: 'm1', nurseId: 'denise', from: 'facility', text: 'Thanks for taking the shift. You will be on the east wing.', at: Date.now() - 72e5 },
      { id: 'm2', nurseId: 'denise', from: 'nurse', text: 'Sounds good. Is the wound cart stocked, or do I bring supplies?', at: Date.now() - 36e5 },
    ],
    notes: [],
    employers: [
      { id: 'cedar', name: FACILITY.name, kind: FACILITY.kind, city: 'Phoenix', status: 'verified' },
      { id: 'paloverde', name: 'Palo Verde Manor', kind: 'Nursing home', city: 'Glendale', status: 'verified' },
      { id: 'cactus', name: 'Cactus Wren LTAC', kind: 'Long-term acute care', city: 'Tempe', status: 'verified' },
      { id: 'bloom', name: 'Desert Bloom Home Health', kind: 'Home healthcare agency', city: 'Mesa', status: 'pending' },
    ],
    reports: [
      { id: 'r1', kind: 'No-show', title: 'Nurse did not arrive at Palo Verde Manor', text: 'Evening shift, reported by the facility. Backup coverage found in 40 minutes.', open: true },
      { id: 'r2', kind: 'Cancellation', title: 'Cactus Wren LTAC canceled within 12 hours', text: 'Night shift, canceled because of low census.', open: true },
    ],
  }
}

export const MAYA_DEMO = {
  name: 'Maya Thompson', photo: MAYA_PHOTO, role: 'RN' as Role, years: 8, city: 'Phoenix', radius: 20,
  bio: 'Geriatric RN with eight years in skilled nursing. I focus on safe medication passes, fall prevention, and clear updates for families.',
  specialties: ['Geriatrics', 'Memory care', 'Wound care'], rateMin: 40, rateMax: 55,
}
export const MAYA_HISTORY = [{ place: 'Mountain View Care Center', role: 'Senior staff RN', years: '2021-2026' }, { place: 'Arroyo Skilled Nursing', role: 'Staff RN', years: '2018-2021' }]

export const MAYA_REVIEWS: Review[] = [
  rv('Copper Ridge Rehab', 5, 'Maya was early, prepared, and great with new admissions.', 'Last week'),
  rv('Saguaro Hospice', 5, 'Calm with residents and clear with families.', '3 weeks ago'),
]
/** Shifts at other facilities, so that the demo nurse has a past and an upcoming schedule. */
export const mayaShifts = (): Offer[] => ([
  ['Palo Verde Manor', 2, E, 50, 'confirmed', 'Long-term care, second floor'],
  ['Copper Ridge Rehab', 5, D, 52, 'confirmed', 'Post-surgical rehab'],
  ['Copper Ridge Rehab', -4, D, 52, 'completed', 'Post-surgical rehab'],
  ['Palo Verde Manor', -9, E, 48, 'completed', 'Long-term care, second floor'],
  ['Palo Verde Manor', -13, D, 50, 'cancelled', 'Long-term care, second floor'],
  ['Saguaro Hospice', -19, D, 50, 'completed', 'Inpatient hospice'],
  ['Copper Ridge Rehab', -26, E, 48, 'completed', 'Post-surgical rehab'],
] as [string, number, Window, number, Offer['status'], string][]).map(([place, d, w, rate, status, unit], i) => ({ id: 'maya' + i, nurseId: 'me', date: day(d), ...w, rate, unit, note: '', urgent: false, status, steps: 4, place }))
export const MAYA_DONE = mayaShifts().filter(o => o.status === 'completed').length

/** Demo state for previewing the nurse dashboard: Maya is signed up and has one confirmed shift. */
export function seedWithShift(): DB {
  const db = seed(), shift = { start: 7, end: 19 }
  db.nurses.push({ ...MAYA_DEMO, id: 'me', miles: CITIES[MAYA_DEMO.city], skills: ['Medication administration', 'Fall prevention', 'Charting'], availability: { ...avail(D, 1, 3), ...avail(E, 6) }, availableNow: false, status: 'verified', creds: creds('RN', [['ACLS certification', 275]], 540), history: MAYA_HISTORY, reviews: MAYA_REVIEWS, shiftsDone: MAYA_DONE })
  db.meId = 'me'; db.offers.push(...mayaShifts())
  const need = db.needs.find(n => n.date === day(3) && n.role === 'RN')!
  need.count++
  db.offers.push({ id: 'preview', nurseId: 'me', date: need.date, ...shift, rate: 50, unit: need.unit, note: '', urgent: false, status: 'confirmed', steps: 4 })
  return db
}
