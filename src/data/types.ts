import type { SceneDef } from '../components/Scene'

export type TopicId =
  | 'basics' | 'signs' | 'priority' | 'junctions' | 'speed' | 'overtake' | 'motorway'
  | 'parking' | 'lights' | 'special' | 'safety' | 'law' | 'hazard' | 'eco'

export type Block =
  | { t: 'p'; text: string }
  | { t: 'h'; text: string }
  | { t: 'rule'; text: string; law?: string }
  | { t: 'tip'; text: string }
  | { t: 'warn'; text: string }
  | { t: 'list'; items: string[] }
  | { t: 'terms'; items: [nl: string, en: string, ru: string][] }
  | { t: 'signs'; codes: string[] }
  | { t: 'scene'; def: SceneDef; caption: string; order?: string[][] }
  | { t: 'table'; head: string[]; rows: string[][] }

export interface Chapter {
  id: TopicId
  n: number
  title: string
  titleEn: string
  summary: string
  minutes: number
  blocks: Block[]
}

export type QKind = 'mc' | 'yesno' | 'number' | 'hazard'

export interface Question {
  id: string
  topic: TopicId
  kind: QKind
  q: string
  /** sign codes to show and/or a traffic scene */
  signs?: string[]
  scene?: SceneDef
  /** play this order after answering (priority questions) */
  order?: string[][]
  options?: string[]
  /** mc: index; yesno: 0 = да, 1 = нет; hazard: 0 тормозить, 1 отпустить газ, 2 ничего; number: value */
  answer: number
  unit?: string
  explain: string
  law?: string
  /** key English exam term(s) */
  en?: string
}
