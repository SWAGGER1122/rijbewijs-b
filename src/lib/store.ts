import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'
import type { Session } from '@supabase/supabase-js'

export interface QStat { c: number; w: number; box: number; due: number; last: number; lastOk: boolean }
export interface ExamRec { at: number; score: number; total: number; passed: boolean; dur: number; wrong: string[] }
export interface Progress {
  v: 1
  q: Record<string, QStat>
  read: Record<string, number>
  exams: ExamRec[]
  signs: Record<string, number>
  updated: number
}

const KEY = 'rijbewijs-progress-v1'
const empty = (): Progress => ({ v: 1, q: {}, read: {}, exams: [], signs: {}, updated: 0 })

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...empty(), ...JSON.parse(raw) }
  } catch { /* storage unavailable */ }
  return empty()
}

let state: Progress = load()
type SyncStatus = 'local' | 'syncing' | 'synced' | 'error'
let session = null as Session | null
let syncStatus = 'local' as SyncStatus
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
}

let pushTimer: ReturnType<typeof setTimeout> | undefined
function schedulePush() {
  if (!session) return
  clearTimeout(pushTimer)
  pushTimer = setTimeout(push, 1500)
}

async function push() {
  if (!session) return
  syncStatus = 'syncing'; emit()
  const { error } = await supabase.from('progress').upsert({ user_id: session.user.id, data: state, updated_at: new Date().toISOString() })
  syncStatus = error ? 'error' : 'synced'; emit()
}

function merge(a: Progress, b: Progress): Progress {
  const q: Record<string, QStat> = { ...a.q }
  for (const [id, s] of Object.entries(b.q ?? {})) if (!q[id] || s.last > q[id].last) q[id] = s
  const read = { ...a.read }
  for (const [id, t] of Object.entries(b.read ?? {})) read[id] = Math.max(read[id] ?? 0, t)
  const signs = { ...a.signs }
  for (const [id, t] of Object.entries(b.signs ?? {})) signs[id] = Math.max(signs[id] ?? 0, t)
  const seen = new Set(a.exams.map((e) => e.at))
  const exams = [...a.exams, ...(b.exams ?? []).filter((e) => !seen.has(e.at))].sort((x, y) => x.at - y.at)
  return { v: 1, q, read, signs, exams, updated: Math.max(a.updated, b.updated ?? 0) }
}

async function pull() {
  if (!session) return
  syncStatus = 'syncing'; emit()
  const { data, error } = await supabase.from('progress').select('data').eq('user_id', session.user.id).maybeSingle()
  if (error) { syncStatus = 'error'; emit(); return }
  if (data?.data) state = merge(state, data.data as Progress)
  persist(); emit()
  await push()
}

supabase.auth.getSession().then(({ data }) => { session = data.session; emit(); if (session) pull() })
supabase.auth.onAuthStateChange((_e, s) => {
  const was = session?.user.id
  session = s
  if (s && s.user.id !== was) pull()
  if (!s) syncStatus = 'local'
  emit()
})

function update(fn: (p: Progress) => void) {
  const next: Progress = structuredClone(state)
  fn(next)
  next.updated = Date.now()
  state = next
  persist(); emit(); schedulePush()
}

const DAY = 86400000
const INTERVALS = [0, 1, 3, 7, 16, 35]

export const actions = {
  answer(id: string, ok: boolean) {
    update((p) => {
      const s = p.q[id] ?? { c: 0, w: 0, box: 0, due: 0, last: 0, lastOk: false }
      if (ok) { s.c++; s.box = Math.min(5, s.box + 1) } else { s.w++; s.box = 0 }
      s.last = Date.now(); s.lastOk = ok
      s.due = ok ? Date.now() + INTERVALS[s.box] * DAY : Date.now() + 10 * 60000
      p.q[id] = s
    })
  },
  markRead(chapter: string) { update((p) => { p.read[chapter] = Date.now() }) },
  seeSign(code: string) { if (!state.signs[code]) update((p) => { p.signs[code] = Date.now() }) },
  addExam(e: ExamRec) {
    update((p) => { p.exams.push(e) })
    if (session) supabase.from('exam_results').insert({ score: e.score, total: e.total, passed: e.passed, duration_sec: e.dur, details: { wrong: e.wrong } }).then(() => {})
  },
  reset() { state = empty(); persist(); emit(); schedulePush() },
}

export function useProgress() { return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state) }
let authSnap: { session: Session | null; syncStatus: SyncStatus } = { session, syncStatus }
export function useAuth() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => {
    if (authSnap.session !== session || authSnap.syncStatus !== syncStatus) authSnap = { session, syncStatus }
    return authSnap
  })
}
export const getProgress = () => state
