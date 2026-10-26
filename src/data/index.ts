import type { Chapter, Question, TopicId } from './types'
import { CH_BASICS, CH_SIGNS, CH_PRIORITY, CH_JUNCTIONS, CH_SPEED, CH_OVERTAKE, CH_MOTORWAY } from './chapters1'
import { CH_PARKING, CH_LIGHTS, CH_SPECIAL, CH_SAFETY, CH_LAW, CH_HAZARD, CH_ECO } from './chapters2'
import { Q_BASICS, Q_SIGNS } from './questions1'
import { Q_PRIORITY, Q_JUNCTIONS } from './questions2'
import { Q_HAZARD, Q_HAZARD_THEORY } from './questions3'
import { Q_SPEED, Q_OVERTAKE, Q_MOTORWAY, Q_PARKING, Q_LIGHTS, Q_SPECIAL, Q_SAFETY, Q_LAW, Q_ECO } from './questions4'

export const CHAPTERS: Chapter[] = [CH_BASICS, CH_SIGNS, CH_PRIORITY, CH_JUNCTIONS, CH_SPEED, CH_OVERTAKE, CH_MOTORWAY, CH_PARKING, CH_LIGHTS, CH_SPECIAL, CH_SAFETY, CH_LAW, CH_HAZARD, CH_ECO]
export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c])) as Record<TopicId, Chapter>

export const QUESTIONS: Question[] = [
  ...Q_BASICS, ...Q_SIGNS, ...Q_PRIORITY, ...Q_JUNCTIONS, ...Q_SPEED, ...Q_OVERTAKE, ...Q_MOTORWAY,
  ...Q_PARKING, ...Q_LIGHTS, ...Q_SPECIAL, ...Q_SAFETY, ...Q_LAW, ...Q_HAZARD, ...Q_HAZARD_THEORY, ...Q_ECO,
]
export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))

export const questionsFor = (topic: TopicId) => QUESTIONS.filter((q) => q.topic === topic)

/** exam blueprint: share of the 50 questions per topic (sums to 50) */
export const EXAM_BLUEPRINT: [TopicId, number][] = [
  ['priority', 9], ['hazard', 9], ['signs', 6], ['junctions', 3], ['speed', 3], ['overtake', 3], ['motorway', 3],
  ['parking', 3], ['lights', 2], ['special', 2], ['safety', 3], ['basics', 2], ['law', 1], ['eco', 1],
]

export const SOURCES = [
  { name: 'Reglement verkeersregels en verkeerstekens 1990 (RVV 1990), версия от 1 июля 2026', url: 'https://wetten.overheid.nl/BWBR0004825/' },
  { name: 'Wegenverkeerswet 1994 (WVW), версия от 1 сентября 2026', url: 'https://wetten.overheid.nl/BWBR0006622/' },
  { name: 'Изображения знаков: Bijlage 1 RVV 1990 (официальный репозиторий законов)', url: 'https://repository.officiele-overheidspublicaties.nl/bwb/BWBR0004825/' },
  { name: 'CBR — theorie-examen auto', url: 'https://www.cbr.nl/' },
]
