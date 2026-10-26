import { Fragment, ReactNode } from 'react'

/** renders **bold** markup */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return <>{parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>))}</>
}

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
export const Icon = {
  home: () => <svg viewBox="0 0 24 24" {...P}><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v10h13V10" /></svg>,
  book: () => <svg viewBox="0 0 24 24" {...P}><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z" /><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" /></svg>,
  sign: () => <svg viewBox="0 0 24 24" {...P}><path d="M12 3 21 12 12 21 3 12z" /><path d="M12 21v1" /></svg>,
  practice: () => <svg viewBox="0 0 24 24" {...P}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="m8.5 12.5 2.5 2.5 4.5-5" /></svg>,
  exam: () => <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="13" r="7.5" /><path d="M12 9v4l2.5 2" /><path d="M10 3h4" /></svg>,
  chart: () => <svg viewBox="0 0 24 24" {...P}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>,
  words: () => <svg viewBox="0 0 24 24" {...P}><path d="M4 6h10M9 6v12M14 11h6M17 11v7" /></svg>,
  chev: () => <svg viewBox="0 0 24 24" width="18" height="18" {...P}><path d="m9 6 6 6-6 6" /></svg>,
  replay: () => <svg viewBox="0 0 24 24" width="18" height="18" {...P}><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4h4" /></svg>,
  play: () => <svg viewBox="0 0 24 24" width="18" height="18" {...P}><path d="M7 5v14l11-7z" /></svg>,
}

export function Meter({ value, tone }: { value: number; tone?: 'good' | 'bad' }) {
  return <div className={'meter' + (tone ? ' ' + tone : '')} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></div>
}

export function Page({ children }: { children: ReactNode }) { return <div className="page">{children}</div> }
