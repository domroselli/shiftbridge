export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const day = (n: number, from = new Date()) => iso(new Date(from.getFullYear(), from.getMonth(), from.getDate() + n))
export const toDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const dayNum = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5 }
/** Hours run 0-47. Anything past 24 is the next morning. */
export const hr = (h: number) => { const x = h % 24; return `${x % 12 || 12} ${x < 12 ? 'AM' : 'PM'}` }
export const span = (s: number, e: number) => `${hr(s)} to ${hr(e)}`
export const niceDay = (s: string) => {
  const md = toDate(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  if (s === day(0)) return `Today, ${md}`
  if (s === day(1)) return `Tomorrow, ${md}`
  return toDate(s).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}
export const niceExp = (s: string) => toDate(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
export const uid = () => Math.random().toString(36).slice(2, 10)
