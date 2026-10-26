import { BrowserRouter, NavLink, Route, Routes, Link, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Home from './pages/Home'
import { LearnList, ChapterPage } from './pages/Learn'
import Signs from './pages/Signs'
import { PracticeMenu, PracticeRun } from './pages/Practice'
import Exam from './pages/Exam'
import Account from './pages/Account'
import Glossary from './pages/Glossary'
import { Icon } from './components/ui'
import { useAuth } from './lib/store'

const NAV: { to: string; label: string; icon: () => JSX.Element; end?: boolean }[] = [
  { to: '/', label: 'Главная', icon: Icon.home, end: true },
  { to: '/learn', label: 'Учебник', icon: Icon.book },
  { to: '/signs', label: 'Знаки', icon: Icon.sign },
  { to: '/practice', label: 'Практика', icon: Icon.practice },
  { to: '/exam', label: 'Экзамен', icon: Icon.exam },
]
const NAV_MORE: { to: string; label: string; icon: () => JSX.Element; end?: boolean }[] = [
  { to: '/glossary', label: 'Словарь', icon: Icon.words },
  { to: '/progress', label: 'Прогресс и вход', icon: Icon.chart },
]

function Brand() {
  return <Link to="/" className="brand"><span className="brand-mark">B</span><span>Rijbewijs B</span></Link>
}

function Shell() {
  const { session, syncStatus } = useAuth()
  const loc = useLocation()
  useEffect(() => { document.title = 'Rijbewijs B — теория CBR' }, [loc.pathname])
  return (
    <div className="shell">
      <nav className="side" aria-label="Разделы">
        <Brand />
        {[...NAV, ...NAV_MORE].map((n) => <NavLink key={n.to} to={n.to} end={n.end} className="nav"><n.icon />{n.label}</NavLink>)}
        <div className="foot"><span className={'sync-dot ' + (session ? syncStatus : 'local')} /> {session ? session.user.email : 'Прогресс на этом устройстве'}</div>
      </nav>
      <div>
        <header className="topbar">
          <Brand />
          <span className="spacer" />
          <NavLink to="/glossary" className="btn ghost" style={{ minHeight: 36, padding: '4px 8px' }} aria-label="Словарь"><span style={{ width: 22, height: 22, display: 'inline-block' }}><Icon.words /></span></NavLink>
          <NavLink to="/progress" className="btn ghost" style={{ minHeight: 36, padding: '4px 8px' }} aria-label="Прогресс и вход"><span style={{ width: 22, height: 22, display: 'inline-block' }}><Icon.chart /></span>{session && <span className={'sync-dot ' + syncStatus} />}</NavLink>
        </header>
        <main className="main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/learn" element={<LearnList />} />
            <Route path="/learn/:id" element={<ChapterPage />} />
            <Route path="/signs" element={<Signs />} />
            <Route path="/practice" element={<PracticeMenu />} />
            <Route path="/practice/run" element={<PracticeRun key={loc.search} />} />
            <Route path="/exam" element={<Exam />} />
            <Route path="/glossary" element={<Glossary />} />
            <Route path="/progress" element={<Account />} />
            <Route path="*" element={<div><h1>Страница не найдена</h1><Link to="/">На главную</Link></div>} />
          </Routes>
        </main>
      </div>
      <nav className="tabs" aria-label="Разделы">
        {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end}><n.icon />{n.label}</NavLink>)}
      </nav>
    </div>
  )
}

export default function App() {
  return <BrowserRouter><Shell /></BrowserRouter>
}
