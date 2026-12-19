import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, BadgeCheck, Star, X } from 'lucide-react'
import type { Nurse, Offer, OfferStatus } from './types.ts'
import { hr, niceDay } from './util.ts'
import { rating } from './match.ts'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function Btn({ kind = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'quiet' | 'teal' | 'danger' | 'white' }) {
  const k = { primary: 'bg-blue text-white hover:bg-[#0f52b6]', quiet: 'bg-bluewash text-blue hover:bg-[#d8e6fc]', teal: 'bg-teal text-white hover:bg-[#066b67]', danger: 'bg-redwash text-red hover:bg-[#f8dad7]', white: 'bg-white text-ink border border-line hover:bg-mist' }[kind]
  return <button {...p} className={cx('inline-flex items-center justify-center gap-2 rounded-2xl px-4 min-h-11 py-2 font-semibold transition active:scale-[.98]', k, className)} />
}
export function Avatar({ n, size = 48 }: { n: { name: string; photo?: string }; size?: number }) {
  const [bad, setBad] = useState(false)
  useEffect(() => setBad(false), [n.photo])
  const st = { width: size, height: size, fontSize: size * .36 }
  return n.photo && !bad ? <img src={n.photo} alt={`Portrait of ${n.name}`} onError={() => setBad(true)} style={st} className="rounded-full object-cover shrink-0 bg-line" />
    : <span aria-hidden style={st} className="rounded-full shrink-0 grid place-items-center bg-bluewash text-blue font-bold">{n.name.split(' ').map(x => x[0]).slice(0, 2).join('') || '?'}</span>
}
export const Verified = ({ label }: { label?: boolean }) => <span className="inline-flex items-center gap-1 text-blue align-middle shrink-0"><BadgeCheck size={18} fill="#1463D8" stroke="#fff" aria-label="Verified" />{label && <span className="text-sm font-semibold">Verified</span>}</span>
export function Stars({ n }: { n: Nurse }) {
  const r = rating(n)
  return r === null ? <span className="text-teal font-medium">New to ShiftBridge</span> : <span className="inline-flex items-center gap-1 font-medium"><Star size={14} fill="#F0A020" stroke="#F0A020" />{r.toFixed(1)} <span className="text-soft font-normal">({n.reviews.length})</span></span>
}
export const Tag = ({ tone = 'blue', children }: { tone?: 'blue' | 'teal' | 'amber' | 'red' | 'gray'; children: ReactNode }) =>
  <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap', { blue: 'bg-bluewash text-blue', teal: 'bg-tealwash text-teal', amber: 'bg-amberwash text-amber', red: 'bg-redwash text-red', gray: 'bg-mist text-soft' }[tone])}>{children}</span>
export const STATUS: Record<OfferStatus, [string, 'blue' | 'teal' | 'amber' | 'red' | 'gray']> = {
  pending: ['Awaiting reply', 'amber'], accepted: ['Onboarding', 'blue'], confirmed: ['Confirmed', 'teal'], declined: ['Declined', 'gray'], completed: ['Completed', 'gray'], cancelled: ['Canceled', 'red'], noshow: ['No-show', 'red'],
}
export const StatusTag = ({ s }: { s: OfferStatus }) => <Tag tone={STATUS[s][1]}>{STATUS[s][0]}</Tag>
export const Card = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cx('rounded-[20px] bg-white border border-line/70 p-4', className)}>{children}</div>
export const H = ({ children, side }: { children: ReactNode; side?: ReactNode }) => <div className="flex items-center justify-between mt-6 mb-2.5"><h2 className="text-lg">{children}</h2>{side}</div>
export const Empty = ({ title, children }: { title: string; children: ReactNode }) => <div className="rounded-[20px] border border-dashed border-[#b9c8d5] px-5 py-7 text-center"><p className="font-semibold">{title}</p><p className="text-soft text-[15px] mt-1">{children}</p></div>
export function Pill({ on, children, ...p }: { on: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-pressed={on} {...p} className={cx('inline-flex items-center rounded-full px-3.5 min-h-10 text-[15px] font-medium border transition whitespace-nowrap', on ? 'bg-ink text-white border-ink' : 'bg-white border-line hover:border-[#9db1c2]')}>{children}</button>
}
export function Toggle({ on, set, label }: { on: boolean; set: (b: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)} className={cx('w-13 h-8 rounded-full p-1 transition shrink-0', on ? 'bg-teal' : 'bg-[#b9c8d5]')}><span className={cx('block size-6 rounded-full bg-white transition', on && 'translate-x-5')} /></button>
}
export function Seg({ opts, v, set }: { opts: [string, string][]; v: string; set: (s: string) => void }) {
  return <div className="flex rounded-2xl bg-[#E3EAF0] p-1">{opts.map(([k, l]) => <button key={k} aria-pressed={v === k} onClick={() => set(k)} className={cx('flex-1 rounded-xl min-h-10 text-[15px] font-semibold transition', v === k ? 'bg-white shadow-sm' : 'text-soft')}>{l}</button>)}</div>
}
export const Label = ({ t, children }: { t: string; children: ReactNode }) => <label className="block"><span className="block text-[15px] font-semibold mb-1.5">{t}</span>{children}</label>

/** Overlays mount in the phone frame, not the page body. */
const inFrame = (x: ReactNode) => createPortal(x, document.getElementById('frame') ?? document.body)
export function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), cl = useRef(close); cl.current = close
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null; ref.current?.focus()
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') cl.current() }
    addEventListener('keydown', f); return () => { removeEventListener('keydown', f); prev?.focus?.() }
  }, [])
  return inFrame(<div className="absolute inset-0 z-40 flex items-end bg-ink/45 a-fade" onClick={close}>
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal aria-label={title} onClick={e => e.stopPropagation()} className="a-sheet w-full max-h-[90%] overflow-y-auto noscroll bg-white rounded-t-[28px] p-5 pb-7 outline-none">
      <div className="flex items-center justify-between mb-4"><h2 className="text-xl">{title}</h2><button aria-label="Close" onClick={close} className="size-10 -mr-2 grid place-items-center rounded-full hover:bg-mist"><X size={20} /></button></div>
      {children}
    </div></div>)
}
export const Head = ({ title, back, side }: { title: ReactNode; back: () => void; side?: ReactNode }) =>
  <header className="shrink-0 flex items-center gap-2 px-3 h-14 bg-white border-b border-line"><button onClick={back} aria-label="Back" className="size-10 grid place-items-center rounded-full hover:bg-mist"><ArrowLeft size={21} /></button><div className="flex-1 font-display font-bold text-lg truncate">{title}</div>{side}</header>

/** The bridge: spans a shift's start and end, and fills as the shift is secured. */
export function Bridge({ start, end, progress, light }: { start: number; end: number; progress: number; light?: boolean }) {
  const main = light ? '#fff' : '#1463D8', base = light ? '#ffffff55' : '#C6D5E3', cable = light ? '#7FE3DC' : '#0AA5A0'
  const path = 'M14 62C70 4 230 4 286 62', full = progress >= 1
  return <div>
    <svg viewBox="0 0 300 74" className="w-full block" role="img" aria-label={`${hr(start)} to ${hr(end)}, ${full ? 'confirmed' : `${Math.round(progress * 100)}% secured`}`}>
      {[62, 106, 150, 194, 238].map((x, i) => { const t = (x - 14) / 272, y = 62 - 43.5 * 4 * t * (1 - t); return <line key={x} x1={x} x2={x} y1={y + 2} y2={62} stroke={cable} strokeWidth={3} strokeLinecap="round" style={{ opacity: full ? 1 : 0, transition: `opacity .35s ${.35 + i * .08}s` }} /> })}
      <path d={path} fill="none" stroke={base} strokeWidth={4} strokeLinecap="round" strokeDasharray="1 9" />
      <path d={path} fill="none" stroke={main} strokeWidth={5} strokeLinecap="round" pathLength={100} strokeDasharray="100 200" strokeDashoffset={100 - Math.min(1, progress) * 100} className="arc" style={{ opacity: progress > 0 ? 1 : 0 }} />
      <path d="M8 64H292" stroke={full ? main : base} strokeWidth={4} strokeLinecap="round" className="arc" />
      <circle cx={14} cy={63} r={7} fill={main} /><circle cx={286} cy={63} r={7} fill={full ? main : light ? '#1B4568' : '#fff'} stroke={main} strokeWidth={3} />
      <text x={150} y={full ? 14 : 48} textAnchor="middle" fontSize={full ? 13 : 17} fontWeight={700} fill={light ? '#fff' : '#0B2942'} className="font-display">{end - start} hours</text>
    </svg>
    <div className="flex justify-between font-display font-bold text-[17px] -mt-0.5"><span>{hr(start)}</span><span>{hr(end)}</span></div>
  </div>
}
export const progressOf = (o: Offer) => o.status === 'confirmed' || o.status === 'completed' ? 1 : o.status === 'accepted' ? .2 + o.steps * .2 : 0

export function ShiftRow({ o, who, onClick, children }: { o: Offer; who: { name: string; photo?: string }; onClick?: () => void; children?: ReactNode }) {
  return <Card className="mb-3"><button onClick={onClick} disabled={!onClick} className="w-full text-left flex gap-3 items-center disabled:opacity-100 disabled:cursor-default">
    <Avatar n={who} size={46} /><span className="flex-1 min-w-0"><span className="flex items-center justify-between gap-2"><b className="truncate">{who.name}</b><StatusTag s={o.status} /></span>
      <span className="block text-soft text-[15px]">{niceDay(o.date)}, {hr(o.start)} to {hr(o.end)}</span>
      <span className="block text-[15px]"><b>${((o.end - o.start) * o.rate).toLocaleString()}</b> <span className="text-soft">at ${o.rate} an hour</span></span></span>
  </button>{children}</Card>
}
export const Logo = ({ light }: { light?: boolean }) => <span className="inline-flex items-center gap-2.5 font-display font-extrabold text-xl tracking-tight"><img src="/logo.svg" alt="" className="size-8" /><span className={light ? 'text-white' : ''}>ShiftBridge</span></span>
export const Meter = ({ score }: { score: number }) => <span className="relative grid place-items-center size-14 shrink-0" aria-label={`${score}% match`}>
  <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r="15.5" fill="none" stroke="#E3EAF0" strokeWidth="3.4" /><circle cx="18" cy="18" r="15.5" fill="none" stroke={score >= 85 ? '#0AA5A0' : score >= 65 ? '#1463D8' : '#93A5B5'} strokeWidth="3.4" strokeLinecap="round" pathLength={100} strokeDasharray={`${score} 100`} /></svg>
  <b className="font-display text-[15px]">{score}%</b></span>
