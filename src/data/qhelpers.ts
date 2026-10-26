import type { Question, TopicId } from './types'
import type { Actor, ArmProps, SceneDef } from '../components/Scene'
import type { Arm } from '../lib/geometry'

type Extra = Partial<Pick<Question, 'signs' | 'scene' | 'order' | 'law' | 'en'>>

export const mc = (id: string, topic: TopicId, q: string, options: string[], answer: number, explain: string, extra: Extra = {}): Question =>
  ({ id, topic, kind: 'mc', q, options, answer, explain, ...extra })

export const yn = (id: string, topic: TopicId, q: string, yes: boolean, explain: string, extra: Extra = {}): Question =>
  ({ id, topic, kind: 'yesno', q, options: ['Да', 'Нет'], answer: yes ? 0 : 1, explain, ...extra })

export const num = (id: string, topic: TopicId, q: string, value: number, unit: string, explain: string, extra: Extra = {}): Question =>
  ({ id, topic, kind: 'number', q, answer: value, unit, explain, ...extra })

export const HZ = ['Тормозить', 'Отпустить газ', 'Ничего'] as const
/** answer: 0 brake, 1 release accelerator, 2 nothing */
export const hz = (id: string, scene: SceneDef, answer: 0 | 1 | 2, explain: string, q = 'Что ты делаешь?', extra: Extra = {}): Question =>
  ({ id, topic: 'hazard', kind: 'hazard', q, options: [...HZ], answer, explain, scene, ...extra })

/** shorthand for intersection scenes */
export const X = (armProps: Partial<Record<Arm, ArmProps>>, actors: Actor[], more: Partial<SceneDef> = {}): SceneDef =>
  ({ layout: 'cross', armProps, actors, ...more })
export const T = (armProps: Partial<Record<Arm, ArmProps>>, actors: Actor[], more: Partial<SceneDef> = {}): SceneDef =>
  ({ layout: 'T', armProps, actors, ...more })
export const R = (armProps: Partial<Record<Arm, ArmProps>>, actors: Actor[], more: Partial<SceneDef> = {}): SceneDef =>
  ({ layout: 'roundabout', armProps, actors, ...more })

export const you = (arm: Arm, move: Actor['move'], more: Partial<Actor> = {}): Actor => ({ id: 'y', kind: 'car', arm, move, you: true, indicator: move === 'left' ? 'left' : move === 'right' ? 'right' : undefined, ...more })
export const car = (id: string, label: string, arm: Arm, move: Actor['move'], more: Partial<Actor> = {}): Actor => ({ id, kind: 'car', label, arm, move, indicator: move === 'left' ? 'left' : move === 'right' ? 'right' : undefined, ...more })
export const bike = (id: string, label: string, arm: Arm, move: Actor['move'], more: Partial<Actor> = {}): Actor => ({ id, kind: 'bike', label, arm, move, ...more })

/** sharks + B6 on the given arms, B3 on others */
export const prio = (minor: Arm[], major: Arm[], extra: Partial<Record<Arm, ArmProps>> = {}): Partial<Record<Arm, ArmProps>> => {
  const o: Partial<Record<Arm, ArmProps>> = {}
  minor.forEach((a) => (o[a] = { sharks: true, signs: ['B6'], ...(extra[a] ?? {}) }))
  major.forEach((a) => (o[a] = { signs: ['B3'], ...(extra[a] ?? {}) }))
  Object.entries(extra).forEach(([a, p]) => { if (!o[a as Arm]) o[a as Arm] = p })
  return o
}
