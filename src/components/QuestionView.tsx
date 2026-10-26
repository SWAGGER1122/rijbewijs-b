import { useEffect, useState } from 'react'
import Scene from './Scene'
import { Icon, Rich } from './ui'
import type { Question } from '../data/types'
import { SIGN_BY_CODE } from '../data/signs'

const KEYS = ['A', 'B', 'C', 'D']

export function isCorrect(q: Question, value: number | null): boolean {
  if (value === null || Number.isNaN(value)) return false
  if (q.kind === 'number') return Math.abs(value - q.answer) < 1e-6
  return value === q.answer
}

export function answerText(q: Question): string {
  if (q.kind === 'number') return `${String(q.answer).replace('.', ',')} ${q.unit ?? ''}`.trim()
  return q.options?.[q.answer] ?? ''
}

interface Props {
  q: Question
  /** the chosen value (index or number); null when unanswered */
  value: number | null
  onChange: (v: number | null) => void
  /** show correctness + explanation */
  reveal: boolean
  /** exam mode hides helper hints */
  exam?: boolean
}

export default function QuestionView({ q, value, onChange, reveal, exam }: Props) {
  const [frozen, setFrozen] = useState(false)
  const [replay, setReplay] = useState(0)
  const [playOrder, setPlayOrder] = useState(false)
  const [numText, setNumText] = useState('')

  useEffect(() => { setFrozen(false); setReplay(0); setPlayOrder(false); setNumText('') }, [q.id])
  useEffect(() => { if (reveal && q.order) setPlayOrder(true) }, [reveal, q.order])

  const hazard = q.kind === 'hazard'
  const canAnswer = !reveal && (!hazard || frozen)

  return (
    <div>
      {(q.signs?.length || q.scene) && (
        <div className="qmedia">
          {q.signs?.map((c) => <img key={c} className="sign" src={`/signs/${c}.webp`} alt={exam ? 'Дорожный знак' : `Знак ${c}`} title={exam ? undefined : c} />)}
          {q.scene && (
            <div className="scene-box">
              <Scene def={q.scene} order={q.order} playing={playOrder} onFreeze={() => setFrozen(true)} released={hazard && reveal} replayKey={replay} />
              <div className="scene-overlay">
                {hazard && (frozen || reveal) && <button className="btn" style={{ minHeight: 36, padding: '6px 12px' }} onClick={() => { setFrozen(false); setReplay((r) => r + 1) }}><Icon.replay /> Повторить</button>}
                {q.order && reveal && <button className="btn" style={{ minHeight: 36, padding: '6px 12px' }} onClick={() => { setPlayOrder(true); setReplay((r) => r + 1) }}><Icon.play /> Показать проезд</button>}
              </div>
            </div>
          )}
        </div>
      )}
      <div className="qtext">{q.q}</div>
      {hazard && !frozen && !reveal && <p className="muted small">Смотри ситуацию. Ответить можно, когда анимация остановится.</p>}

      {q.kind === 'number' ? (
        <div className="numin">
          <input inputMode="decimal" aria-label="Ответ числом" value={reveal && value !== null ? String(value).replace('.', ',') : numText} disabled={reveal}
            onChange={(e) => { const t = e.target.value.replace(/[^0-9.,]/g, ''); setNumText(t); const v = parseFloat(t.replace(',', '.')); onChange(t === '' || Number.isNaN(v) ? null : v) }} placeholder="0" />
          <span className="muted">{q.unit}</span>
        </div>
      ) : (
        <div className="opts" role="radiogroup">
          {q.options!.map((o, i) => {
            let cls = 'opt'
            if (reveal) { if (i === q.answer) cls += ' ok'; else if (i === value) cls += ' bad' }
            else if (i === value) cls += ' sel'
            return (
              <button key={i} className={cls} role="radio" aria-checked={value === i} disabled={!canAnswer} onClick={() => onChange(i)}>
                <span className="k">{KEYS[i]}</span><span>{o}</span>
              </button>
            )
          })}
        </div>
      )}

      {reveal && (
        <div className={'feedback ' + (isCorrect(q, value) ? 'ok' : 'bad')}>
          <div className="verdict">{isCorrect(q, value) ? 'Правильно' : `Неправильно. Правильный ответ: ${answerText(q)}`}</div>
          <div><Rich text={q.explain} /></div>
          {(q.law || q.en || q.signs?.length) && (
            <div className="law">
              {q.law && <span>Основание: {q.law}. </span>}
              {q.signs?.map((c) => SIGN_BY_CODE[c] && <span key={c}>Знак {c} — «{SIGN_BY_CODE[c].nl}» / {SIGN_BY_CODE[c].en}. </span>)}
              {q.en && <span>English: {q.en}.</span>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
