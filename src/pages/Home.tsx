import { Link } from 'react-router-dom'
import { CHAPTERS, QUESTIONS, SOURCES } from '../data'
import { useProgress } from '../lib/store'
import { Meter } from '../components/ui'

export default function Home() {
  const p = useProgress()
  const read = CHAPTERS.filter((c) => p.read[c.id]).length
  const next = CHAPTERS.find((c) => !p.read[c.id])
  const mastered = QUESTIONS.filter((q) => (p.q[q.id]?.box ?? 0) >= 2).length
  const due = QUESTIONS.filter((q) => p.q[q.id] && p.q[q.id].due <= Date.now()).length
  const last = p.exams[p.exams.length - 1]
  const started = Object.keys(p.q).length > 0 || read > 0

  return (
    <div>
      <section className="hero">
        <h1>Теория на права B в Нидерландах — с нуля</h1>
        <p>Учебник на русском с голландскими и английскими терминами, все официальные знаки, вопросы с разбором и пробный экзамен в формате CBR.</p>
        <div className="facts">
          <div className="fact"><b>50</b><span>вопросов на экзамене</span></div>
          <div className="fact"><b>44</b><span>нужно ответить верно</span></div>
          <div className="fact"><b>30</b><span>минут</span></div>
        </div>
      </section>

      {next && (
        <Link to={`/learn/${next.id}`} className="card next" style={{ textDecoration: 'none', color: 'inherit', display: 'flex' }}>
          <span className="badge">{next.n}</span>
          <span style={{ flex: 1 }}>
            <span className="muted small" style={{ display: 'block' }}>{started ? 'Продолжить' : 'Начни отсюда'}</span>
            <b>{next.title}</b>
            <span className="muted small" style={{ display: 'block' }}>{next.summary}</span>
          </span>
        </Link>
      )}

      <div className="grid2" style={{ marginTop: 12 }}>
        <div className="card">
          <div className="stat"><b className="num">{read} / {CHAPTERS.length}</b><span>глав прочитано</span></div>
          <div style={{ marginTop: 10 }}><Meter value={read / CHAPTERS.length} /></div>
        </div>
        <div className="card">
          <div className="stat"><b className="num">{mastered} / {QUESTIONS.length}</b><span>вопросов усвоено</span></div>
          <div style={{ marginTop: 10 }}><Meter value={mastered / QUESTIONS.length} tone="good" /></div>
        </div>
      </div>

      <div className="grid2" style={{ marginTop: 12 }}>
        <Link className="card" to="/practice/run?mode=due" style={{ textDecoration: 'none', color: 'inherit' }}>
          <h3 style={{ marginBottom: 4 }}>Повторение</h3>
          <p className="muted small" style={{ margin: 0 }}>{due > 0 ? `${due} вопросов ждут повторения` : '15 вопросов: новые и те, что пора повторить'}</p>
        </Link>
        <Link className="card" to="/exam" style={{ textDecoration: 'none', color: 'inherit' }}>
          <h3 style={{ marginBottom: 4 }}>Пробный экзамен</h3>
          <p className="muted small" style={{ margin: 0 }}>{last ? `Последний: ${last.score}/50 — ${last.passed ? 'сдал' : 'не сдал'}` : '50 вопросов, 30 минут, как в CBR'}</p>
        </Link>
      </div>

      <h2>Как готовиться</h2>
      <ol style={{ paddingLeft: '1.2em' }}>
        <li>Читай главы учебника по порядку и после каждой проходи тест.</li>
        <li>Параллельно учи знаки — по 1–2 группы в день в разделе «Знаки».</li>
        <li>Каждый день — «Повторение»: приложение само подбирает вопросы, в которых ты ошибался.</li>
        <li>Когда все главы прочитаны, сдавай пробные экзамены. Цель — стабильно 46+ из 50.</li>
        <li>Перед настоящим экзаменом пройди хотя бы один официальный пробный экзамен у школы с лицензией CBR — чтобы привыкнуть к их формулировкам.</li>
      </ol>

      <h2>Сам экзамен</h2>
      <p>С 7 апреля 2025 года экзамен CBR на категорию B — это один блок из 50 вопросов за 30 минут (45 минут с дополнительным временем). Нужно минимум 44 правильных ответа. Вместо фото на распознавание опасностей теперь короткие анимации от лица водителя. Экзамен можно сдавать на английском. Записываются на сайте <a href="https://www.cbr.nl/" target="_blank" rel="noreferrer">cbr.nl</a>; цену и свободные даты смотри там.</p>

      <h2>Источники</h2>
      <ul className="small">
        {SOURCES.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></li>)}
      </ul>
      <p className="muted small">Вопросы составлены по тексту законов, это не официальные вопросы CBR. Если найдёшь ошибку — сообщи, исправим.</p>
    </div>
  )
}
