import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CHAPTERS, QUESTIONS, CHAPTER_BY_ID } from '../data'
import type { Question, TopicId } from '../data/types'
import QuestionView, { isCorrect } from '../components/QuestionView'
import { actions, getProgress, useProgress } from '../lib/store'
import { Icon, Meter } from '../components/ui'
import { topicAccuracy } from './Learn'

function shuffle<T>(a: T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

export function buildSet(mode: string, topic?: string, n = 15): Question[] {
  const p = getProgress()
  const now = Date.now()
  if (topic) return shuffle(QUESTIONS.filter((q) => q.topic === topic))
  if (mode === 'mistakes') return shuffle(QUESTIONS.filter((q) => p.q[q.id] && !p.q[q.id].lastOk))
  if (mode === 'due') {
    const due = QUESTIONS.filter((q) => p.q[q.id] && p.q[q.id].due <= now)
    const fresh = QUESTIONS.filter((q) => !p.q[q.id])
    return [...shuffle(due), ...shuffle(fresh)].slice(0, n)
  }
  if (mode === 'new') return shuffle(QUESTIONS.filter((q) => !p.q[q.id])).slice(0, n)
  return shuffle(QUESTIONS).slice(0, n)
}

export function PracticeMenu() {
  const p = useProgress()
  const now = Date.now()
  const wrong = QUESTIONS.filter((q) => p.q[q.id] && !p.q[q.id].lastOk).length
  const due = QUESTIONS.filter((q) => p.q[q.id] && p.q[q.id].due <= now).length
  const fresh = QUESTIONS.filter((q) => !p.q[q.id]).length
  const modes = [
    { m: 'due', t: 'Умное повторение', s: due > 0 ? `${due} вопросов пора повторить + новые` : 'Новые вопросы и те, что пора повторить', },
    { m: 'mistakes', t: 'Мои ошибки', s: wrong ? `${wrong} вопросов, где последний ответ был неверным` : 'Пока ошибок нет', disabled: !wrong },
    { m: 'new', t: 'Только новые', s: `${fresh} ещё не решённых вопросов`, disabled: !fresh },
    { m: 'mix', t: 'Случайные 15', s: 'Вопросы из всех тем вперемешку' },
  ]
  return (
    <div>
      <h1>Практика</h1>
      <p className="muted">После каждого ответа — объяснение и статья закона. Вопросы, на которых ошибаешься, приходят чаще (интервальное повторение).</p>
      <div className="list" style={{ marginBottom: 22 }}>
        {modes.map((x) => x.disabled
          ? <div key={x.m} style={{ padding: '14px 16px', opacity: .55 }}><div className="li-title">{x.t}</div><div className="li-sub">{x.s}</div></div>
          : <Link key={x.m} to={`/practice/run?mode=${x.m}`}><span className="li-main"><span className="li-title">{x.t}</span><span className="li-sub" style={{ display: 'block' }}>{x.s}</span></span><span className="chev"><Icon.chev /></span></Link>)}
      </div>
      <h2>По темам</h2>
      <div className="list">
        {CHAPTERS.map((c) => {
          const a = topicAccuracy(p, c.id)
          return (
            <Link key={c.id} to={`/practice/run?topic=${c.id}`}>
              <span className="badge">{c.n}</span>
              <span className="li-main">
                <span className="li-title">{c.title}</span>
                <span className="li-sub" style={{ display: 'block' }}>{a.total} вопросов · решено {a.seen} · усвоено {a.mastered}</span>
                <span style={{ display: 'block', marginTop: 6, maxWidth: 260 }}><Meter value={a.mastered / a.total} tone="good" /></span>
              </span>
              <span className="chev"><Icon.chev /></span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function PracticeRun() {
  const [sp] = useSearchParams()
  const topic = sp.get('topic') as TopicId | null
  const mode = sp.get('mode') ?? 'mix'
  const nav = useNavigate()
  const set = useMemo(() => buildSet(mode, topic ?? undefined), [mode, topic])
  const [i, setI] = useState(0)
  const [val, setVal] = useState<number | null>(null)
  const [reveal, setReveal] = useState(false)
  const [score, setScore] = useState(0)

  if (!set.length) return <div className="card"><p>Здесь пока нет вопросов.</p><Link className="btn" to="/practice">Назад</Link></div>
  if (i >= set.length) {
    return (
      <div className="card stack">
        <h1>Готово</h1>
        <div className="result-big">{score} / {set.length}</div>
        <Meter value={score / set.length} tone={score / set.length >= 0.88 ? 'good' : 'bad'} />
        <p className="muted">На экзамене нужно 44 из 50 — это 88 %.</p>
        <div className="row">
          <button className="btn primary" onClick={() => { setI(0); setScore(0); setVal(null); setReveal(false); nav(0) }}>Ещё раз</button>
          <Link className="btn" to="/practice">К практике</Link>
          {topic && <Link className="btn ghost" to={`/learn/${topic}`}>Перечитать главу</Link>}
        </div>
      </div>
    )
  }
  const q = set[i]
  const check = () => {
    const ok = isCorrect(q, val)
    actions.answer(q.id, ok)
    if (ok) setScore((s) => s + 1)
    setReveal(true)
  }
  const nextQ = () => { setI((x) => x + 1); setVal(null); setReveal(false); window.scrollTo(0, 0) }
  return (
    <div>
      <div className="qhead">
        <Link to="/practice" className="btn ghost" style={{ minHeight: 36, padding: '4px 8px' }} aria-label="Выйти">✕</Link>
        <Meter value={i / set.length} />
        <span className="muted num small">{i + 1}/{set.length}</span>
      </div>
      <div className="row" style={{ marginBottom: 10 }}><span className="pill blue">{CHAPTER_BY_ID[q.topic].title}</span></div>
      <div className="card">
        <QuestionView q={q} value={val} onChange={setVal} reveal={reveal} />
      </div>
      <div className="bottombar">
        {!reveal
          ? <button className="btn primary block" disabled={val === null} onClick={check}>Проверить</button>
          : <button className="btn primary block" onClick={nextQ}>{i + 1 < set.length ? 'Дальше' : 'Результат'}</button>}
      </div>
    </div>
  )
}
