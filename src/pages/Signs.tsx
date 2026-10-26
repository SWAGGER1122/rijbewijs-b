import { useEffect, useMemo, useState } from 'react'
import { SIGNS, SIGN_BY_CODE, SIGN_GROUPS } from '../data/signs'
import { actions, useProgress } from '../lib/store'

export function SignModal({ code, onClose }: { code: string; onClose: () => void }) {
  const s = SIGN_BY_CODE[code]
  useEffect(() => {
    actions.seeSign(code)
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [code, onClose])
  if (!s) return null
  const g = SIGN_GROUPS.find((x) => x.id === s.group)
  return (
    <div className="modal-bg" onClick={onClose} role="dialog" aria-modal="true" aria-label={s.ru}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <img className="big" src={`/signs/${s.code}.webp`} alt={s.ru} />
        <h2 style={{ marginTop: 0 }}>{s.ru}</h2>
        <dl className="kv">
          <dt>Код</dt><dd><b>{s.code}</b> · группа «{g?.ru}»</dd>
          <dt>Официально (NL)</dt><dd lang="nl">{s.nl}</dd>
          <dt>English</dt><dd lang="en">{s.en}</dd>
        </dl>
        {s.tip && <div className="tip">{s.tip}</div>}
        <button className="btn block" onClick={onClose}>Закрыть</button>
      </div>
    </div>
  )
}

function shuffle<T>(a: T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

function SignDrill({ group, onExit }: { group: string; onExit: () => void }) {
  const pool = useMemo(() => SIGNS.filter((s) => (group === 'all' ? s.group !== 'K' : s.group === group)), [group])
  const [n, setN] = useState(0)
  const [score, setScore] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const round = useMemo(() => {
    const target = pool[Math.floor(Math.random() * pool.length)]
    const others = shuffle(SIGNS.filter((s) => s.code !== target.code && s.group === target.group && s.ru !== target.ru)).slice(0, 2)
    const fill = others.length < 2 ? shuffle(SIGNS.filter((s) => s.code !== target.code)).slice(0, 2 - others.length) : []
    const opts = shuffle([target, ...others, ...fill])
    return { target, opts }
  }, [n, pool])
  const done = pick !== null
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}><b>Тренировка знаков</b><span className="muted num">{score} / {n}</span></div>
      <img src={`/signs/${round.target.code}.webp`} alt="Какой это знак?" style={{ width: 140, height: 140, objectFit: 'contain', display: 'block', margin: '14px auto', background: '#fff', borderRadius: 12, padding: 8 }} />
      <div className="opts">
        {round.opts.map((o, i) => (
          <button key={o.code} className={'opt' + (done ? (o.code === round.target.code ? ' ok' : i === pick ? ' bad' : '') : '')} disabled={done}
            onClick={() => { setPick(i); if (o.code === round.target.code) setScore((s) => s + 1); actions.seeSign(round.target.code) }}>
            <span className="k">{'ABC'[i]}</span><span>{o.ru}</span>
          </button>
        ))}
      </div>
      {done && round.target.tip && <div className="tip">{round.target.tip}</div>}
      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn primary" disabled={!done} onClick={() => { setN((x) => x + 1); setPick(null) }}>Следующий</button>
        <button className="btn ghost" onClick={onExit}>Закончить</button>
      </div>
    </div>
  )
}

export default function Signs() {
  const [g, setG] = useState('all')
  const [open, setOpen] = useState<string | null>(null)
  const [drill, setDrill] = useState(false)
  const p = useProgress()
  const list = SIGNS.filter((s) => g === 'all' || s.group === g)
  const grp = SIGN_GROUPS.find((x) => x.id === g)
  return (
    <div>
      <h1>Знаки</h1>
      <p className="muted">Все {SIGNS.length} знаков из приложения 1 к RVV 1990, с официальными изображениями. Изучено: {Object.keys(p.signs).length}.</p>
      <div className="chips" role="tablist">
        <button className={'chip' + (g === 'all' ? ' on' : '')} onClick={() => setG('all')}>Все</button>
        {SIGN_GROUPS.map((x) => <button key={x.id} className={'chip' + (g === x.id ? ' on' : '')} onClick={() => setG(x.id)}>{x.id} · {x.ru}</button>)}
      </div>
      {drill ? <SignDrill group={g} onExit={() => setDrill(false)} /> : (
        <>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <span className="muted small" style={{ flex: 1, minWidth: 200 }}>{grp ? grp.about : 'Нажми на знак, чтобы увидеть описание.'}</span>
            <button className="btn primary" onClick={() => setDrill(true)}>Тренировать {grp ? `группу ${grp.id}` : 'знаки'}</button>
          </div>
          <div className="signgrid">
            {list.map((s) => (
              <button key={s.code} className="signcard" onClick={() => setOpen(s.code)}>
                <img src={`/signs/${s.code}.webp`} alt="" loading="lazy" />
                <span className="code">{s.code}{p.signs[s.code] ? ' ✓' : ''}</span>
                <span className="nm">{s.ru}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {open && <SignModal code={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
