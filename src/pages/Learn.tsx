import { Link, useParams, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { CHAPTERS, CHAPTER_BY_ID, questionsFor } from '../data'
import type { Block, TopicId } from '../data/types'
import { Icon, Meter, Rich } from '../components/ui'
import Scene from '../components/Scene'
import { actions, useProgress } from '../lib/store'
import { SignModal } from './Signs'
import { SIGN_BY_CODE } from '../data/signs'

export function topicAccuracy(p: ReturnType<typeof useProgress>, topic: TopicId) {
  const qs = questionsFor(topic)
  let seen = 0, mastered = 0, ok = 0
  for (const q of qs) { const s = p.q[q.id]; if (s) { seen++; if (s.lastOk) ok++; if (s.box >= 2) mastered++ } }
  return { total: qs.length, seen, mastered, ok }
}

export function LearnList() {
  const p = useProgress()
  return (
    <div>
      <h1>Учебник</h1>
      <p className="muted">14 глав по темам экзамена CBR. Читай по порядку: каждая следующая опирается на предыдущие. После главы — короткий тест.</p>
      <div className="list">
        {CHAPTERS.map((c) => {
          const a = topicAccuracy(p, c.id)
          const done = !!p.read[c.id]
          return (
            <Link key={c.id} to={`/learn/${c.id}`}>
              <span className={'badge' + (done ? ' done' : '')}>{c.n}</span>
              <span className="li-main">
                <span className="li-title">{c.title}</span>
                <span className="li-sub" style={{ display: 'block' }}>{c.summary}</span>
                {a.seen > 0 && <span style={{ display: 'block', marginTop: 6, maxWidth: 240 }}><Meter value={a.mastered / a.total} tone="good" /></span>}
              </span>
              <span className="chev"><Icon.chev /></span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

function BlockView({ b, onSign }: { b: Block; onSign: (c: string) => void }) {
  const [play, setPlay] = useState(false)
  const [k, setK] = useState(0)
  switch (b.t) {
    case 'p': return <p><Rich text={b.text} /></p>
    case 'h': return <h2>{b.text}</h2>
    case 'rule': return <div className="rule"><Rich text={b.text} />{b.law && <span className="law">{b.law}</span>}</div>
    case 'tip': return <div className="tip"><Rich text={b.text} /></div>
    case 'warn': return <div className="warn"><Rich text={b.text} /></div>
    case 'list': return <ul>{b.items.map((i, n) => <li key={n}><Rich text={i} /></li>)}</ul>
    case 'terms': return (
      <table className="terms"><tbody>{b.items.map(([nl, en, ru]) => <tr key={nl}><td lang="nl">{nl}</td><td lang="en">{en}</td><td>{ru}</td></tr>)}</tbody></table>
    )
    case 'signs': return (
      <div className="signrow">{b.codes.map((c) => <button key={c} className="signchip" onClick={() => onSign(c)} title={SIGN_BY_CODE[c]?.ru}><img src={`/signs/${c}.webp`} alt={SIGN_BY_CODE[c]?.ru ?? c} loading="lazy" />{c}</button>)}</div>
    )
    case 'scene': return (
      <figure className="scene">
        <div className="scene-box"><Scene def={b.def} order={b.order} playing={play || !!b.def.freezeAt} replayKey={k} released /></div>
        <figcaption>
          {b.caption}{' '}
          {(b.order || b.def.actors.some((a) => a.keys || a.speed)) && <button className="btn ghost" style={{ minHeight: 30, padding: '2px 6px' }} onClick={() => { setPlay(true); setK((x) => x + 1) }}><Icon.play /> {play ? 'Ещё раз' : 'Показать'}</button>}
        </figcaption>
      </figure>
    )
    case 'table': return (
      <div className="tbl-wrap"><table className="tbl"><thead><tr>{b.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Rich text={c} /></td>)}</tr>)}</tbody></table></div>
    )
  }
}

export function ChapterPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const c = CHAPTER_BY_ID[id as TopicId]
  const [sign, setSign] = useState<string | null>(null)
  const p = useProgress()
  useEffect(() => { window.scrollTo(0, 0) }, [id])
  if (!c) return <p>Глава не найдена. <Link to="/learn">К учебнику</Link></p>
  const idx = CHAPTERS.indexOf(c)
  const next = CHAPTERS[idx + 1]
  const prev = CHAPTERS[idx - 1]
  const nq = questionsFor(c.id).length
  return (
    <article className="chapter">
      <Link to="/learn" className="small">← Учебник</Link>
      <div className="row" style={{ marginTop: 10 }}><span className="badge">{c.n}</span><span className="muted small">{c.minutes} мин чтения · <span lang="en">{c.titleEn}</span></span></div>
      <h1>{c.title}</h1>
      <p className="lead">{c.summary}</p>
      {c.blocks.map((b, i) => <BlockView key={i} b={b} onSign={setSign} />)}
      <div className="card" style={{ marginTop: 28 }}>
        <h3>Проверь себя</h3>
        <p className="muted">{nq} вопросов по этой главе, с объяснениями.</p>
        <div className="row">
          <button className="btn primary" onClick={() => { actions.markRead(c.id); nav(`/practice/run?topic=${c.id}`) }}>Пройти тест по главе</button>
          {!p.read[c.id] && <button className="btn" onClick={() => actions.markRead(c.id)}>Отметить как прочитанную</button>}
          {p.read[c.id] && <span className="pill blue">Глава прочитана</span>}
        </div>
      </div>
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
        {prev ? <Link className="btn" to={`/learn/${prev.id}`}>← {prev.title}</Link> : <span />}
        {next && <Link className="btn" to={`/learn/${next.id}`} onClick={() => actions.markRead(c.id)}>{next.title} →</Link>}
      </div>
      {sign && <SignModal code={sign} onClose={() => setSign(null)} />}
    </article>
  )
}
