import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { actions, useAuth, useProgress } from '../lib/store'
import { CHAPTERS, QUESTIONS } from '../data'
import { Meter } from '../components/ui'
import { topicAccuracy } from './Learn'

function AuthForm() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null); setMsg(null); setBusy(true)
    if (mode === 'up') {
      const { data, error } = await supabase.auth.signUp({ email, password: pw, options: { emailRedirectTo: window.location.origin + '/progress' } })
      if (error) setErr(translate(error.message))
      else if (!data.session) setMsg('Почти готово: открой письмо от Supabase и подтверди адрес. Потом войди здесь.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pw })
      if (error) setErr(translate(error.message))
    }
    setBusy(false)
  }
  return (
    <form className="card" onSubmit={submit}>
      <h3>{mode === 'in' ? 'Вход' : 'Создать аккаунт'}</h3>
      <p className="muted small">Аккаунт нужен, чтобы прогресс был одинаковым на телефоне и компьютере. Без входа всё сохраняется только на этом устройстве.</p>
      <label className="fld">Эл. почта<input className="text" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="fld">Пароль<input className="text" type="password" required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      {err && <p className="err">{err}</p>}
      {msg && <div className="tip">{msg}</div>}
      <div className="row">
        <button className="btn primary" disabled={busy}>{mode === 'in' ? 'Войти' : 'Создать аккаунт'}</button>
        <button type="button" className="btn ghost" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? 'Создать аккаунт' : 'У меня есть аккаунт'}</button>
      </div>
    </form>
  )
}

function translate(m: string) {
  if (/Invalid login/i.test(m)) return 'Неверная почта или пароль.'
  if (/Email not confirmed/i.test(m)) return 'Почта ещё не подтверждена — открой письмо и нажми ссылку.'
  if (/already registered/i.test(m)) return 'Такой аккаунт уже есть — войди.'
  if (/Password should be/i.test(m)) return 'Пароль слишком короткий (минимум 6 символов).'
  return m
}

export default function Account() {
  const { session, syncStatus } = useAuth()
  const p = useProgress()
  const exams = p.exams
  const passRate = exams.length ? exams.filter((e) => e.passed).length / exams.length : 0
  const answered = Object.keys(p.q).length
  return (
    <div className="stack">
      <h1>Прогресс</h1>
      <div className="grid2">
        <div className="card"><div className="stat"><b className="num">{answered} / {QUESTIONS.length}</b><span>вопросов решено хотя бы раз</span></div></div>
        <div className="card"><div className="stat"><b className="num">{exams.length ? `${Math.round(passRate * 100)} %` : '—'}</b><span>пробных экзаменов сдано ({exams.length} всего)</span></div></div>
      </div>

      <div className="card">
        <h3>По темам</h3>
        <table className="tbl" style={{ minWidth: 0 }}>
          <tbody>
            {CHAPTERS.map((c) => {
              const a = topicAccuracy(p, c.id)
              return (
                <tr key={c.id}>
                  <td style={{ width: '45%' }}><Link to={`/practice/run?topic=${c.id}`}>{c.title}</Link></td>
                  <td><Meter value={a.mastered / a.total} tone="good" /></td>
                  <td className="num muted small" style={{ whiteSpace: 'nowrap' }}>{a.mastered}/{a.total}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {session ? (
        <div className="card">
          <h3>Аккаунт</h3>
          <p>Ты вошёл как <b>{session.user.email}</b>.</p>
          <p className="muted small"><span className={'sync-dot ' + syncStatus} /> {syncStatus === 'synced' ? 'Прогресс синхронизирован' : syncStatus === 'syncing' ? 'Синхронизация…' : syncStatus === 'error' ? 'Ошибка синхронизации — попробую снова при следующем ответе' : 'Только на этом устройстве'}</p>
          <button className="btn" onClick={() => supabase.auth.signOut()}>Выйти</button>
        </div>
      ) : <AuthForm />}

      <div className="card">
        <h3>Сбросить прогресс</h3>
        <p className="muted small">Удалит ответы, прочитанные главы и историю экзаменов{session ? ' на всех устройствах' : ''}.</p>
        <button className="btn" onClick={() => { if (window.confirm('Удалить весь прогресс?')) actions.reset() }}>Сбросить</button>
      </div>
    </div>
  )
}
