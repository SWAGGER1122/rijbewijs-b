import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { EXAM_BLUEPRINT, QUESTIONS, CHAPTER_BY_ID } from '../data'
import type { Question } from '../data/types'
import QuestionView, { isCorrect, answerText } from '../components/QuestionView'
import { actions, getProgress, useProgress } from '../lib/store'
import { Meter } from '../components/ui'

const TOTAL = 50, PASS = 44, SECONDS = 30 * 60

function shuffle<T>(a: T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

function buildExam(): Question[] {
  const p = getProgress()
  const picked: Question[] = []
  for (const [topic, n] of EXAM_BLUEPRINT) {
    // prefer questions not answered correctly recently, then the rest
    const pool = QUESTIONS.filter((q) => q.topic === topic)
    const weak = shuffle(pool.filter((q) => !p.q[q.id]?.lastOk))
    const strong = shuffle(pool.filter((q) => p.q[q.id]?.lastOk))
    picked.push(...[...weak, ...strong].slice(0, n))
  }
  const rest = shuffle(QUESTIONS.filter((q) => !picked.includes(q)))
  while (picked.length < TOTAL && rest.length) picked.push(rest.pop()!)
  // CBR mixes topics; keep hazard animations spread out
  return shuffle(picked).slice(0, TOTAL)
}

function fmt(s: number) { const m = Math.floor(s / 60), r = s % 60; return `${m}:${String(r).padStart(2, '0')}` }

export default function Exam() {
  const [phase, setPhase] = useState<'intro' | 'run' | 'done'>('intro')
  const [qs, setQs] = useState<Question[]>([])
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [i, setI] = useState(0)
  const [left, setLeft] = useState(SECONDS)
  const started = useRef(0)
  const p = useProgress()

  useEffect(() => {
    if (phase !== 'run') return
    const t = setInterval(() => {
      const l = SECONDS - Math.floor((Date.now() - started.current) / 1000)
      setLeft(l)
      if (l <= 0) finish()
    }, 500)
    return () => clearInterval(t)
  })

  useEffect(() => {
    if (phase !== 'run') return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [phase])

  const start = () => {
    const set = buildExam()
    setQs(set); setAnswers(set.map(() => null)); setI(0); setLeft(SECONDS); started.current = Date.now(); setPhase('run'); window.scrollTo(0, 0)
  }
  function finish() {
    if (phase !== 'run') return
    const wrong = qs.filter((q, k) => !isCorrect(q, answers[k])).map((q) => q.id)
    qs.forEach((q, k) => actions.answer(q.id, isCorrect(q, answers[k])))
    const score = TOTAL - wrong.length
    actions.addExam({ at: Date.now(), score, total: TOTAL, passed: score >= PASS, dur: Math.min(SECONDS, Math.round((Date.now() - started.current) / 1000)), wrong })
    setPhase('done'); window.scrollTo(0, 0)
  }

  const score = useMemo(() => qs.filter((q, k) => isCorrect(q, answers[k])).length, [qs, answers])

  if (phase === 'intro') {
    const last = p.exams.slice(-5).reverse()
    return (
      <div className="stack">
        <h1>Пробный экзамен CBR</h1>
        <div className="card">
          <div className="row" style={{ gap: 28 }}>
            <div className="stat"><b className="num">50</b><span>вопросов</span></div>
            <div className="stat"><b className="num">30</b><span>минут</span></div>
            <div className="stat"><b className="num">44</b><span>нужно для сдачи</span></div>
          </div>
          <p style={{ marginTop: 14 }}>Как на настоящем экзамене CBR с 7 апреля 2025: один блок из 50 вопросов, вперемешку правила, знаки и анимации. Правильные ответы и объяснения — только в конце.</p>
          <p className="muted small">Вопросы этого приложения составлены по закону (RVV 1990, WVW 1994) и не являются официальными вопросами CBR: их база закрыта. Темы и формат те же. Анимации здесь — вид сверху, в CBR — от лица водителя.</p>
          <button className="btn primary" onClick={start}>Начать экзамен</button>
        </div>
        {last.length > 0 && (
          <div className="card">
            <h3>Последние попытки</h3>
            <div className="list" style={{ boxShadow: 'none' }}>
              {last.map((e) => (
                <div key={e.at} style={{ padding: '10px 14px', display: 'flex', gap: 12, alignItems: 'center' }}>
                  <b className="num" style={{ width: 64 }}>{e.score}/{e.total}</b>
                  <span className={'pill'} style={{ color: e.passed ? 'var(--green)' : 'var(--red)' }}>{e.passed ? 'сдал' : 'не сдал'}</span>
                  <span className="muted small">{new Date(e.at).toLocaleDateString('ru-RU')} · {fmt(e.dur)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  if (phase === 'done') {
    const passed = score >= PASS
    const wrongQs = qs.map((q, k) => ({ q, a: answers[k] })).filter(({ q, a }) => !isCorrect(q, a))
    return (
      <div className="stack">
        <div className="card">
          <div className="muted">Результат</div>
          <div className="result-big" style={{ color: passed ? 'var(--green)' : 'var(--red)' }}>{score} / {TOTAL}</div>
          <p style={{ marginTop: 8, fontWeight: 700 }}>{passed ? 'Сдал! На настоящем экзамене этого бы хватило.' : `Не сдал: нужно минимум ${PASS}. Не хватило ${PASS - score}.`}</p>
          <Meter value={score / TOTAL} tone={passed ? 'good' : 'bad'} />
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn primary" onClick={start}>Новый экзамен</button>
            <Link className="btn" to="/practice/run?mode=mistakes">Разобрать ошибки</Link>
          </div>
        </div>
        {wrongQs.length > 0 && <h2>Ошибки ({wrongQs.length})</h2>}
        {wrongQs.map(({ q, a }) => (
          <div className="card" key={q.id}>
            <div className="row" style={{ marginBottom: 8 }}><span className="pill blue">{CHAPTER_BY_ID[q.topic].title}</span></div>
            <QuestionView q={q} value={a} onChange={() => {}} reveal />
            {a === null && <p className="muted small">Ты не ответил на этот вопрос. Правильно: {answerText(q)}.</p>}
          </div>
        ))}
      </div>
    )
  }

  const q = qs[i]
  const answered = answers.filter((x) => x !== null).length
  return (
    <div>
      <div className="exam-top">
        <span className={'timer' + (left < 300 ? ' low' : '')} aria-live="off">{fmt(Math.max(0, left))}</span>
        <div style={{ flex: 1 }}><Meter value={(i + 1) / TOTAL} /></div>
        <span className="num muted">{i + 1}/{TOTAL}</span>
      </div>
      <div className="card">
        <QuestionView q={q} value={answers[i]} onChange={(v) => setAnswers((arr) => arr.map((x, k) => (k === i ? v : x)))} reveal={false} exam />
      </div>
      <div className="bottombar">
        {i > 0 && <button className="btn" onClick={() => setI(i - 1)}>Назад</button>}
        {i + 1 < TOTAL
          ? <button className="btn primary block" onClick={() => { setI(i + 1); window.scrollTo(0, 0) }}>{answers[i] === null ? 'Пропустить' : 'Дальше'}</button>
          : <button className="btn primary block" onClick={() => { if (answered < TOTAL && !confirmEnd(TOTAL - answered)) return; finish() }}>Завершить</button>}
      </div>
    </div>
  )
}

function confirmEnd(n: number) { return window.confirm(`Без ответа: ${n}. Завершить экзамен?`) }
