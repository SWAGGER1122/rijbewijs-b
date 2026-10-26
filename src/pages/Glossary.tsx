import { useState } from 'react'
import { CHAPTERS } from '../data'

const EXTRA: [string, string, string][] = [
  ['voorrang verlenen', 'give way / yield', 'уступить дорогу'],
  ['voorrangsweg', 'priority road', 'главная дорога'],
  ['gelijkwaardig kruispunt', 'uncontrolled junction', 'равнозначный перекрёсток'],
  ['rechts heeft voorrang', 'priority to the right', 'правило правой руки'],
  ['bijzondere manoeuvre', 'special manoeuvre', 'особый манёвр'],
  ['inhalen', 'overtake', 'обгонять'],
  ['invoegen', 'merge', 'встраиваться (въезд на магистраль)'],
  ['uitvoegen', 'exit / leave the motorway', 'съезжать с магистрали'],
  ['ritsen', 'zip merge', 'встраивание «застёжкой»'],
  ['voorsorteren', 'get in lane', 'занять полосу перед поворотом'],
  ['afslaan', 'turn', 'поворачивать'],
  ['richtingaanwijzer', 'indicator', 'поворотник'],
  ['stilstaan', 'stop (standing still)', 'остановка'],
  ['parkeren', 'park', 'стоянка'],
  ['dimlicht', 'dipped headlights', 'ближний свет'],
  ['grootlicht', 'main beam', 'дальний свет'],
  ['mistachterlicht', 'rear fog light', 'задний противотуманный фонарь'],
  ['gevarendriehoek', 'warning triangle', 'аварийный треугольник'],
  ['alarmlichten', 'hazard lights', 'аварийная сигнализация'],
  ['remmen', 'brake', 'тормозить'],
  ['gas loslaten', 'release the accelerator', 'отпустить газ'],
  ['niets', 'do nothing', 'ничего не делать'],
  ['remweg', 'braking distance', 'тормозной путь'],
  ['reactieafstand', 'reaction distance', 'путь реакции'],
  ['stopafstand', 'stopping distance', 'остановочный путь'],
  ['dode hoek', 'blind spot', 'мёртвая зона'],
  ['spitsstrook', 'peak-hour lane', 'полоса часа пик'],
  ['rijstrook', 'lane', 'полоса'],
  ['invoegstrook', 'acceleration lane', 'полоса разгона'],
  ['uitrijstrook', 'deceleration lane', 'полоса торможения'],
  ['overweg', 'level crossing', 'железнодорожный переезд'],
  ['slagboom', 'barrier', 'шлагбаум'],
  ['verkeersregelaar', 'traffic controller', 'регулировщик'],
  ['aanwijzing', 'instruction', 'указание (регулировщика)'],
  ['beginnend bestuurder', 'novice driver', 'начинающий водитель'],
  ['kenteken', 'registration (number plate)', 'номерной знак, регистрация'],
  ['APK', 'MOT / periodic vehicle inspection', 'техосмотр'],
  ['WA-verzekering', 'third-party liability insurance', 'страховка ответственности'],
  ['aanhangwagen', 'trailer', 'прицеп'],
  ['kinderbeveiligingssysteem', 'child restraint system', 'детское удерживающее устройство'],
  ['autogordel', 'seat belt', 'ремень безопасности'],
  ['zebrapad', 'zebra crossing', 'пешеходный переход'],
  ['rotonde', 'roundabout', 'круговое движение'],
  ['file', 'traffic jam', 'пробка'],
  ['bebording', 'signage', 'знаки'],
  ['onderbord', 'sub-sign', 'табличка под знаком'],
  ['uitgezonderd', 'except', 'кроме'],
]

export default function Glossary() {
  const [q, setQ] = useState('')
  const all = new Map<string, [string, string, string]>()
  for (const c of CHAPTERS) for (const b of c.blocks) if (b.t === 'terms') for (const t of b.items) all.set(t[0], t)
  for (const t of EXTRA) if (!all.has(t[0])) all.set(t[0], t)
  const list = [...all.values()].sort((a, b) => a[0].localeCompare(b[0], 'nl'))
  const f = q.trim().toLowerCase()
  const shown = f ? list.filter((t) => t.some((x) => x.toLowerCase().includes(f))) : list
  return (
    <div>
      <h1>Словарь</h1>
      <p className="muted">Голландский — английский — русский. Экзамен ты сдаёшь на английском, а знаки и надписи на дорогах — на нидерландском.</p>
      <input className="text" placeholder="Поиск: voorrang, overtake, обгон…" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 14 }} aria-label="Поиск по словарю" />
      <div className="card" style={{ padding: '6px 14px' }}>
        <table className="terms" style={{ margin: 0 }}>
          <tbody>{shown.map(([nl, en, ru]) => <tr key={nl}><td lang="nl">{nl}</td><td lang="en" style={{ display: 'table-cell' }}>{en}</td><td>{ru}</td></tr>)}</tbody>
        </table>
        {!shown.length && <p className="muted" style={{ padding: 10 }}>Ничего не найдено.</p>}
      </div>
    </div>
  )
}
