export type Role = 'RN' | 'LPN' | 'CNA'
export type Window = { start: number; end: number }
export type Cred = { id: string; name: string; number?: string; file?: string; expires?: string; status: 'verified' | 'expiring' | 'issue'; note: string }
export type Review = { by: string; stars: number; text: string; when: string }
export type Nurse = {
  id: string; name: string; photo: string; role: Role; bio: string; specialties: string[]; skills: string[]; years: number
  rateMin: number; rateMax: number; city: string; miles: number; radius: number
  availability: Record<string, Window>; availableNow: boolean
  status: 'verified' | 'pending' | 'suspended' | 'rejected'
  creds: Cred[]; history: { place: string; role: string; years: string }[]; reviews: Review[]; shiftsDone: number
}
export type OfferStatus = 'pending' | 'accepted' | 'confirmed' | 'declined' | 'completed' | 'cancelled' | 'noshow'
export type Offer = { id: string; nurseId: string; date: string; start: number; end: number; rate: number; unit: string; note: string; urgent: boolean; status: OfferStatus; steps: number; reviewed?: boolean
  /** Set when the shift is at a facility other than the demo account. Cedar Grove never sees these shifts. */
  place?: string
}
export type Msg = { id: string; nurseId: string; from: 'nurse' | 'facility'; text: string; at: number }
export type Note = { id: string; to: string; title: string; text: string; offerId?: string; read: boolean }
export type Employer = { id: string; name: string; kind: string; city: string; status: 'verified' | 'pending' | 'suspended' | 'rejected' }
export type Report = { id: string; kind: 'No-show' | 'Cancellation' | 'Complaint'; title: string; text: string; open: boolean }
export type Need = { id: string; date: string; start: number; end: number; role: Role; count: number; unit: string }
export type DB = { needs: Need[]; seeded: string; meId: string | null; nurses: Nurse[]; offers: Offer[]; msgs: Msg[]; notes: Note[]; employers: Employer[]; reports: Report[]; saved: string[] }
export type Req = { role?: Role; specialty?: string; minYears?: number; date?: string; start?: number; end?: number; maxMiles?: number; maxRate?: number; certs: string[]; now?: boolean; minRating?: number }
