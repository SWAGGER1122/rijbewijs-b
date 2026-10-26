import { useEffect, useMemo, useRef, useState } from 'react'
import { Arm, Lane, Move, Pt, ROT, along, crossPath, polyLength, rot, roundaboutPath, RING_R } from '../lib/geometry'

export type ActorKind = 'car' | 'truck' | 'bus' | 'tram' | 'bike' | 'moped' | 'ped' | 'child' | 'ambulance' | 'police' | 'fire' | 'tractor' | 'ball' | 'scooter' | 'van' | 'wheelchair' | 'dog'

export interface Actor {
  id: string
  kind: ActorKind
  label?: string
  you?: boolean
  color?: string
  arm?: Arm
  move?: Move
  lane?: Lane
  queue?: number
  path?: Pt[]
  /** distance along path at t=0 (defaults to the stop line for arm actors, 0 for explicit paths) */
  d0?: number
  t0?: number
  speed?: number
  /** keyframes [time s, distance px] – overrides t0/speed */
  keys?: [number, number][]
  indicator?: 'left' | 'right'
  siren?: boolean
  hazard?: boolean
  brake?: boolean
  /** time (s) from which brake lights are on */
  brakeAt?: number
  /** extra offset start for arm actors (px further away from intersection) */
  back?: number
}

export interface ArmProps {
  unpaved?: boolean
  sharks?: boolean
  stopLine?: boolean
  signs?: string[]
  cycle?: boolean
  cycleLane?: boolean
  zebra?: boolean
  light?: 'red' | 'yellow' | 'green' | 'off' | 'flash'
  exit?: boolean // uitrit: the arm is a driveway crossing the sidewalk
  oneway?: 'in' | 'out'
  tramIn?: boolean
}

export interface SceneDef {
  layout: 'cross' | 'T' | 'roundabout' | 'road' | 'motorway' | 'rail'
  arms?: Arm[]
  armProps?: Partial<Record<Arm, ArmProps>>
  tram?: 'NS' | 'EW'
  builtUp?: boolean
  actors: Actor[]
  road?: { cycle?: boolean; centre?: 'dashed' | 'solid' | 'none'; parkedRight?: number[]; parkedLeft?: number[]; busStop?: number; zebraAt?: number; signs?: { code: string; y: number; side?: 'L' | 'R' }[]; curve?: boolean; trees?: boolean; school?: boolean; oncomingLane?: boolean; night?: boolean; fog?: boolean; rain?: boolean; narrow?: boolean; speedBump?: number }
  motorway?: { merge?: boolean; lanes?: 2 | 3; signs?: { code: string; y: number }[]; jam?: boolean; matrix?: string[] }
  rail?: { barriers?: 'down' | 'up' | 'none'; lights?: 'red' | 'white' | 'off' }
  freezeAt?: number
  duration?: number
  night?: boolean
}

const SPEED: Record<ActorKind, number> = {
  car: 70, van: 65, truck: 55, bus: 55, tram: 50, bike: 34, moped: 50, scooter: 30, ped: 16, child: 22, ambulance: 95, police: 95, fire: 85, tractor: 30, ball: 40, wheelchair: 12, dog: 30,
}

function actorPath(a: Actor, def: SceneDef): Pt[] {
  if (a.path) return a.path
  if (!a.arm) return [[200, 200], [200, 200]]
  if (def.layout === 'roundabout') return roundaboutPath(a.arm, a.move ?? 'straight', a.queue ?? 0, -(a.back ?? 0))
  return crossPath(a.arm, a.move ?? 'straight', a.lane ?? (a.kind === 'bike' || a.kind === 'moped' || a.kind === 'scooter' ? ((def.armProps?.[a.arm]?.cycle) ? 'cycle' : 'road') : a.kind === 'ped' || a.kind === 'child' ? 'sidewalk' : 'road'), a.queue ?? 0, -(a.back ?? 0), def.armProps?.[a.arm]?.zebra && !(a.kind === 'ped' || a.kind === 'child') ? 22 : 0)
}

interface Prepared { a: Actor; pts: Pt[]; acc: number[]; rest: number }

function prepare(def: SceneDef): Prepared[] {
  return def.actors.map((a) => {
    const pts = actorPath(a, def)
    const acc = polyLength(pts)
    const rest = a.d0 ?? (a.path ? 0 : acc[1])
    return { a, pts, acc, rest }
  })
}

function distAt(p: Prepared, t: number, order?: string[][]): number {
  const { a, rest } = p
  if (a.keys && a.keys.length) {
    const k = a.keys
    if (t <= k[0][0]) return k[0][1]
    for (let i = 1; i < k.length; i++) {
      if (t <= k[i][0]) {
        const f = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0] || 1)
        return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * f
      }
    }
    return k[k.length - 1][1]
  }
  const sp = a.speed ?? SPEED[a.kind]
  if (order) {
    const g = order.findIndex((grp) => grp.includes(a.id))
    if (g < 0) return rest
    const start = g * 1.6
    return rest + Math.max(0, t - start) * sp
  }
  if (a.speed === 0) return rest
  return rest + Math.max(0, t - (a.t0 ?? 0)) * sp
}

/* ---------- drawing helpers ---------- */

const ASPHALT = '#4a4f57'
const ASPHALT_DARK = '#3d4249'
const LINE = '#f4f4f0'
const CYCLE = '#b4544a'
const WALK = '#c9c4ba'
const GRASS = '#8fb46a'
const GRASS_DARK = '#7aa257'
const SAND = '#c9a96e'

function SignAt({ code, x, y, s = 30 }: { code: string; x: number; y: number; s?: number }) {
  return (
    <g>
      <line x1={x} y1={y + s / 2 - 2} x2={x} y2={y + s / 2 + 8} stroke="#6b6f75" strokeWidth={2} />
      <image href={`/signs/${code}.webp`} x={x - s / 2} y={y - s / 2} width={s} height={s} preserveAspectRatio="xMidYMid meet" />
    </g>
  )
}

function Light({ x, y, c }: { x: number; y: number; c: ArmProps['light'] }) {
  const on = (k: string) => (c === k || (c === 'flash' && k === 'yellow') ? 1 : 0.18)
  return (
    <g transform={`translate(${x - 7} ${y - 19})`}>
      <rect width={14} height={38} rx={4} fill="#1f2226" stroke="#0e0f11" />
      <circle cx={7} cy={8} r={4.5} fill="#ff3b30" opacity={on('red')} />
      <circle cx={7} cy={19} r={4.5} fill="#ffcc00" opacity={on('yellow')}>
        {c === 'flash' && <animate attributeName="opacity" values="1;0.15;1" dur="1s" repeatCount="indefinite" />}
      </circle>
      <circle cx={7} cy={30} r={4.5} fill="#34c759" opacity={on('green')} />
    </g>
  )
}

function Sharks({ arm }: { arm: Arm }) {
  // triangles across the incoming lane of `arm`, points towards approaching traffic
  const tris = [0, 1, 2, 3].map((i) => {
    const x0 = 202 + i * 9.5
    const pts: Pt[] = [[x0, 244], [x0 + 7, 244], [x0 + 3.5, 255]]
    return pts.map((p) => rot(p, ROT[arm]).join(',')).join(' ')
  })
  return <g fill={LINE}>{tris.map((p, i) => <polygon key={i} points={p} />)}</g>
}

function StopLine({ arm }: { arm: Arm }) {
  const a = rot([201, 244], ROT[arm]); const b = rot([239, 250], ROT[arm])
  return <rect x={Math.min(a[0], b[0])} y={Math.min(a[1], b[1])} width={Math.abs(a[0] - b[0])} height={Math.abs(a[1] - b[1])} fill={LINE} />
}

function Zebra({ arm, base = 252 }: { arm: Arm; base?: number }) {
  const bars = []
  for (let i = 0; i < 8; i++) {
    const p1 = rot([162 + i * 10, base], ROT[arm]); const p2 = rot([168 + i * 10, base + 20], ROT[arm])
    bars.push(<rect key={i} x={Math.min(p1[0], p2[0])} y={Math.min(p1[1], p2[1])} width={Math.abs(p2[0] - p1[0])} height={Math.abs(p2[1] - p1[1])} fill={LINE} />)
  }
  return <g>{bars}</g>
}

function rectArm(arm: Arm, x0: number, y0: number, x1: number, y1: number, fill: string, key?: string | number, extra?: object) {
  const a = rot([x0, y0], ROT[arm]); const b = rot([x1, y1], ROT[arm])
  return <rect key={key} x={Math.min(a[0], b[0])} y={Math.min(a[1], b[1])} width={Math.abs(a[0] - b[0])} height={Math.abs(a[1] - b[1])} fill={fill} {...extra} />
}

function House({ x, y, w, h, roof = '#a5584a' }: { x: number; y: number; w: number; h: number; roof?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={roof} rx={2} />
      <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke="rgba(0,0,0,.18)" strokeWidth={1.5} />
    </g>
  )
}

function Tree({ x, y, r = 11 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x + 2} cy={y + 2} r={r} fill="rgba(0,0,0,.15)" />
      <circle cx={x} cy={y} r={r} fill="#4f8a3c" />
      <circle cx={x - r / 3} cy={y - r / 3} r={r / 2.2} fill="#5f9c49" />
    </g>
  )
}

function Corners({ builtUp, arms }: { builtUp?: boolean; arms: Arm[] }) {
  const quads: [number, number, number, number][] = [[0, 0, 160, 160], [240, 0, 400, 160], [0, 240, 160, 400], [240, 240, 400, 400]]
  return (
    <g>
      {builtUp
        ? quads.map(([x0, y0, x1, y1], i) => (
            <g key={i}>
              <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={WALK} />
              <rect x={x0 + (x0 === 0 ? 0 : 18)} y={y0 + (y0 === 0 ? 0 : 18)} width={x1 - x0 - 18} height={y1 - y0 - 18} fill="#a9b79a" />
              <House x={x0 === 0 ? 30 : 270} y={y0 === 0 ? 30 : 270} w={70} h={52} roof={i % 2 ? '#8d5b4c' : '#a5584a'} />
              <Tree x={x0 === 0 ? 120 : 285} y={y0 === 0 ? 120 : 368} r={10} />
            </g>
          ))
        : quads.map(([x0, y0, x1, y1], i) => (
            <g key={i}>
              <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={i % 2 ? GRASS : GRASS_DARK} />
              <Tree x={x0 === 0 ? 120 : 280} y={y0 === 0 ? 125 : 280} r={12} />
              <Tree x={x0 === 0 ? 40 : 360} y={y0 === 0 ? 60 : 340} r={14} />
            </g>
          ))}
      {/* fill missing arms with corner material */}
      {(['S', 'W', 'N', 'E'] as Arm[]).filter((a) => !arms.includes(a)).map((a) =>
        rectArm(a, 160, 240, 240, 400, builtUp ? '#a9b79a' : GRASS, 'm' + a),
      )}
    </g>
  )
}

/* ---------- vehicles ---------- */

function Vehicle({ a, x, y, ang, t, youLabel }: { a: Actor; x: number; y: number; ang: number; t: number; youLabel: string }) {
  const blink = Math.floor(t * 2.5) % 2 === 0
  const col = a.color ?? (a.you ? '#1f5bd8' : '#d8d4cc')
  let body: JSX.Element
  switch (a.kind) {
    case 'truck':
      body = (
        <g>
          <rect x={-12} y={-34} width={24} height={16} rx={3} fill={a.color ?? '#e0a526'} stroke="#222" strokeWidth={1} />
          <rect x={-12} y={-16} width={24} height={50} rx={2} fill="#eceae5" stroke="#555" strokeWidth={1} />
          <rect x={-9} y={-31} width={18} height={5} rx={1} fill="#26303a" />
        </g>
      )
      break
    case 'bus':
      body = (
        <g>
          <rect x={-12} y={-34} width={24} height={68} rx={4} fill={a.color ?? '#e9d23a'} stroke="#333" strokeWidth={1} />
          <rect x={-9} y={-31} width={18} height={6} rx={1} fill="#26303a" />
          <rect x={-8} y={-18} width={16} height={46} rx={2} fill="rgba(0,0,0,.08)" />
        </g>
      )
      break
    case 'tram':
      body = (
        <g>
          <rect x={-12} y={-50} width={24} height={100} rx={8} fill={a.color ?? '#f0f0ec'} stroke="#333" strokeWidth={1} />
          <rect x={-12} y={-18} width={24} height={4} fill="#d23b2f" />
          <rect x={-12} y={16} width={24} height={4} fill="#d23b2f" />
          <rect x={-9} y={-46} width={18} height={7} rx={2} fill="#26303a" />
          <line x1={0} y1={-30} x2={0} y2={-38} stroke="#333" strokeWidth={2} />
        </g>
      )
      break
    case 'bike':
    case 'moped':
    case 'scooter':
      body = (
        <g>
          <rect x={-1.5} y={-11} width={3} height={22} rx={1.5} fill="#222" />
          <line x1={-6} y1={-6} x2={6} y2={-6} stroke="#222" strokeWidth={2} />
          <circle cx={0} cy={1} r={5.5} fill={a.color ?? (a.kind === 'moped' ? '#2f7d6d' : a.kind === 'scooter' ? '#7d4fb2' : '#e2603b')} />
          <circle cx={0} cy={0} r={3.5} fill={a.kind === 'moped' ? '#111' : '#f1c9a5'} />
        </g>
      )
      break
    case 'ped':
    case 'child':
    case 'wheelchair': {
      const r = a.kind === 'child' ? 4.5 : 6
      body = (
        <g>
          <ellipse cx={0} cy={0} rx={r + 2} ry={r - 1} fill={a.color ?? (a.kind === 'child' ? '#e8483f' : '#3c6fb0')} />
          <circle cx={0} cy={0} r={r - 2} fill="#5a3b2a" />
          {a.kind === 'wheelchair' && <rect x={-7} y={-2} width={14} height={9} rx={2} fill="none" stroke="#111" strokeWidth={1.5} />}
        </g>
      )
      break
    }
    case 'dog':
      body = <g><ellipse cx={0} cy={0} rx={3.5} ry={7} fill="#8a5a2b" /><circle cx={0} cy={-7} r={3} fill="#8a5a2b" /></g>
      break
    case 'ball':
      body = <g><circle r={5} fill="#f5f5f5" stroke="#d33" strokeWidth={1.5} /><path d="M-5 0 H5" stroke="#d33" /></g>
      break
    case 'tractor':
      body = (
        <g>
          <rect x={-11} y={-16} width={22} height={32} rx={3} fill={a.color ?? '#3f8a3a'} stroke="#222" />
          <rect x={-14} y={4} width={5} height={12} fill="#222" /><rect x={9} y={4} width={5} height={12} fill="#222" />
          <rect x={-6} y={-6} width={12} height={10} fill="#26303a" />
        </g>
      )
      break
    default: {
      const special = a.kind === 'ambulance' ? '#d9e021' : a.kind === 'police' ? '#ffffff' : a.kind === 'fire' ? '#d42b1f' : col
      const len = a.kind === 'van' || a.kind === 'ambulance' || a.kind === 'fire' ? 22 : 18
      body = (
        <g>
          <rect x={-10} y={-len} width={20} height={len * 2} rx={5} fill={special} stroke="rgba(0,0,0,.55)" strokeWidth={1} />
          <rect x={-8} y={-len + 7} width={16} height={7} rx={2} fill="#24303d" />
          <rect x={-8} y={len - 9} width={16} height={5} rx={2} fill="#24303d" />
          {a.kind === 'ambulance' && <><rect x={-10} y={-2} width={20} height={4} fill="#2c63d6" /><rect x={-10} y={6} width={20} height={4} fill="#2c63d6" /></>}
          {a.kind === 'police' && <><rect x={-10} y={-3} width={20} height={4} fill="#1e3c8c" /><rect x={-10} y={2} width={20} height={3} fill="#f08a1c" /></>}
          {(a.siren || a.kind === 'ambulance' || a.kind === 'police' || a.kind === 'fire') && a.siren !== false && (
            <>
              <rect x={-7} y={-len + 14} width={6} height={4} rx={1} fill={blink ? '#3a7bff' : '#0d2a66'} />
              <rect x={1} y={-len + 14} width={6} height={4} rx={1} fill={blink ? '#0d2a66' : '#3a7bff'} />
            </>
          )}
        </g>
      )
    }
  }
  const lenFor = a.kind === 'tram' ? 50 : a.kind === 'bus' || a.kind === 'truck' ? 34 : 18
  const showInd = (side: 'left' | 'right') => (a.indicator === side || a.hazard) && blink
  const isCarLike = !['ped', 'child', 'ball', 'dog', 'wheelchair', 'bike'].includes(a.kind)
  const small = ['ped', 'child', 'ball', 'dog', 'wheelchair', 'bike', 'moped', 'scooter'].includes(a.kind)
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang})`}>
      {a.you && <circle r={a.kind === 'tram' ? 54 : 28} fill="rgba(31,91,216,.16)" />}
      {small ? <g transform="scale(1.35)">{body}</g> : body}
      {isCarLike && !small && (
        <>
          <circle cx={-9} cy={-lenFor + 2} r={2.6} fill={showInd('left') ? '#ffae00' : 'transparent'} />
          <circle cx={9} cy={-lenFor + 2} r={2.6} fill={showInd('right') ? '#ffae00' : 'transparent'} />
          <circle cx={-9} cy={lenFor - 2} r={2.6} fill={showInd('left') ? '#ffae00' : (a.brake || (a.brakeAt !== undefined && t >= a.brakeAt)) ? '#ff2b2b' : 'transparent'} />
          <circle cx={9} cy={lenFor - 2} r={2.6} fill={showInd('right') ? '#ffae00' : (a.brake || (a.brakeAt !== undefined && t >= a.brakeAt)) ? '#ff2b2b' : 'transparent'} />
        </>
      )}
      {(a.label || a.you) && (
        <g transform={`rotate(${-ang}) translate(${small ? '15 -15' : '0 0'})`}>
          <circle r={9.5} cx={0} cy={0} fill={a.you ? '#1f5bd8' : '#111'} stroke="#fff" strokeWidth={2} />
          <text x={0} y={3.6} textAnchor="middle" fontSize={a.you && !a.label ? 7 : 10.5} fontWeight={800} fill="#fff" fontFamily="Overpass, sans-serif">
            {a.label ?? youLabel}
          </text>
        </g>
      )}
    </g>
  )
}

/* ---------- layouts ---------- */

function CrossLayout({ def }: { def: SceneDef }) {
  const arms = def.layout === 'T' ? def.arms ?? ['S', 'W', 'E'] : def.arms ?? ['S', 'W', 'N', 'E']
  const ap = def.armProps ?? {}
  return (
    <g>
      <Corners builtUp={def.builtUp} arms={arms} />
      {arms.map((arm) => {
        const p = ap[arm] ?? {}
        const els: JSX.Element[] = []
        if (p.cycle) {
          els.push(rectArm(arm, 244, 240, 264, 400, CYCLE, 'cy1'))
          els.push(rectArm(arm, 136, 240, 156, 400, CYCLE, 'cy2'))
        }
        els.push(rectArm(arm, 160, 240, 240, 400, p.unpaved ? SAND : p.exit ? '#8d9096' : ASPHALT, 'road'))
        if (p.unpaved) for (let i = 0; i < 9; i++) els.push(rectArm(arm, 168 + ((i * 37) % 64), 250 + i * 17, 172 + ((i * 37) % 64), 254 + i * 17, '#a8894f', 'g' + i))
        if (p.exit) {
          els.push(rectArm(arm, 156, 240, 160, 400, WALK, 'ex1'))
          els.push(rectArm(arm, 240, 240, 244, 400, WALK, 'ex2'))
          for (let i = 0; i < 6; i++) els.push(rectArm(arm, 160, 244 + i * 8, 240, 246 + i * 8, 'rgba(255,255,255,.18)', 'exl' + i))
        }
        if (!p.unpaved && !p.exit) for (let y = 262; y < 400; y += 26) els.push(rectArm(arm, 199, y, 201, y + 14, LINE, 'cl' + y))
        if (p.cycleLane) els.push(rectArm(arm, 226, 250, 228, 400, LINE, 'cln'))
        if (p.zebra) els.push(<Zebra key="z" arm={arm} base={258} />)
        return <g key={arm}>{els}</g>
      })}
      {/* centre box */}
      <rect x={160} y={160} width={80} height={80} fill={ASPHALT} />
      {/* cycle path crossings through the centre box edges */}
      {arms.map((arm) => {
        const p = ap[arm] ?? {}
        return (
          <g key={'m' + arm}>
            {p.sharks && <Sharks arm={arm} />}
            {p.stopLine && <StopLine arm={arm} />}
          </g>
        )
      })}
      {def.tram && (
        <g stroke="#9aa0a7" strokeWidth={1.6}>
          {def.tram === 'NS'
            ? <><line x1={192} y1={0} x2={192} y2={400} /><line x1={208} y1={0} x2={208} y2={400} /></>
            : <><line x1={0} y1={192} x2={400} y2={192} /><line x1={0} y1={208} x2={400} y2={208} /></>}
        </g>
      )}
      {arms.map((arm) => {
        const p = ap[arm] ?? {}
        const out: JSX.Element[] = []
        const [sx, sy] = rot([p.cycle ? 278 : 262, 292], ROT[arm])
        ;(p.signs ?? []).forEach((code, i) => {
          const off = rot([0, i * 34], ROT[arm])
          out.push(<SignAt key={code + i} code={code} x={sx + off[0] - 200} y={sy + off[1] - 200} />)
        })
        if (p.light) {
          const [lx, ly] = rot([p.cycle ? 275 : 252, 262], ROT[arm])
          out.push(<Light key="l" x={lx} y={ly} c={p.light} />)
        }
        return <g key={'s' + arm}>{out}</g>
      })}
    </g>
  )
}

function RoundaboutLayout({ def }: { def: SceneDef }) {
  const arms = def.arms ?? ['S', 'W', 'N', 'E']
  const ap = def.armProps ?? {}
  return (
    <g>
      <rect width={400} height={400} fill={def.builtUp ? '#a9b79a' : GRASS} />
      {arms.map((arm) => {
        const p = ap[arm] ?? {}
        return (
          <g key={arm}>
            {p.cycle && rectArm(arm, 244, 270, 264, 400, CYCLE)}
            {rectArm(arm, 160, 250, 240, 400, ASPHALT)}
            {rectArm(arm, 196, 262, 204, 400, '#d6d2c6', 'island')}
            {p.sharks !== false && (
              <g fill={LINE}>
                {[0, 1, 2].map((i) => {
                  const x0 = 206 + i * 11
                  return <polygon key={i} points={([[x0, 268], [x0 + 8, 268], [x0 + 4, 278]] as Pt[]).map((q) => rot(q, ROT[arm]).join(',')).join(' ')} />
                })}
              </g>
            )}
            {p.zebra && <Zebra arm={arm} base={300} />}
          </g>
        )
      })}
      {Object.keys(ap).length > 0 && arms.some((a) => ap[a]?.cycle) && <circle cx={200} cy={200} r={RING_R + 40} fill="none" stroke={CYCLE} strokeWidth={18} />}
      <circle cx={200} cy={200} r={RING_R + 22} fill={ASPHALT} />
      <circle cx={200} cy={200} r={RING_R - 22} fill="#d6d2c6" />
      <circle cx={200} cy={200} r={RING_R - 28} fill={GRASS} />
      <Tree x={200} y={200} r={14} />
      {arms.map((arm) => {
        const p = ap[arm] ?? {}
        const [sx, sy] = rot([p.cycle ? 280 : 262, 320], ROT[arm])
        return <g key={'s' + arm}>{(p.signs ?? []).map((c, i) => <SignAt key={c} code={c} x={sx} y={sy + i * 34} />)}</g>
      })}
    </g>
  )
}

function RoadLayout({ def }: { def: SceneDef }) {
  const r = def.road ?? {}
  const els: JSX.Element[] = []
  const roadL = r.narrow ? 172 : 160, roadR = r.narrow ? 228 : 240
  els.push(<rect key="bg" width={400} height={400} fill={def.builtUp ? '#a9b79a' : GRASS} />)
  if (def.builtUp) {
    els.push(<rect key="swl" x={100} y={0} width={60 - (r.cycle ? 22 : 0)} height={400} fill={WALK} />)
    els.push(<rect key="swr" x={240 + (r.cycle ? 22 : 0)} y={0} width={60} height={400} fill={WALK} />)
    ;[20, 120, 220, 320].forEach((y, i) => { els.push(<House key={'hl' + y} x={20} y={y} w={66} h={78} roof={i % 2 ? '#8d5b4c' : '#a5584a'} />); els.push(<House key={'hr' + y} x={314} y={y + 10} w={66} h={78} roof={i % 2 ? '#a5584a' : '#7e6a5a'} />) })
  } else if (r.trees !== false) {
    ;[30, 130, 230, 330].forEach((y) => { els.push(<Tree key={'tl' + y} x={120} y={y} />); els.push(<Tree key={'tr' + y} x={285} y={y + 40} />) })
  }
  if (r.cycle) { els.push(<rect key="cl" x={138} y={0} width={20} height={400} fill={CYCLE} />); els.push(<rect key="cr" x={242} y={0} width={20} height={400} fill={CYCLE} />) }
  els.push(<rect key="road" x={roadL} y={0} width={roadR - roadL} height={400} fill={ASPHALT} />)
  if (r.parkedRight) els.push(<rect key="pkR" x={240} y={0} width={24} height={400} fill={ASPHALT_DARK} />)
  if (r.parkedLeft) els.push(<rect key="pkL" x={136} y={0} width={24} height={400} fill={ASPHALT_DARK} />)
  if (r.centre === 'solid') els.push(<rect key="c" x={199} y={0} width={2} height={400} fill={LINE} />)
  else if (r.centre !== 'none') for (let y = -10; y < 400; y += 26) els.push(<rect key={'c' + y} x={199} y={y} width={2} height={14} fill={LINE} />)
  if (r.busStop !== undefined) {
    els.push(<rect key="bs" x={236} y={r.busStop - 40} width={4} height={80} fill="#f2c200" />)
    for (let y = r.busStop - 40; y < r.busStop + 40; y += 10) els.push(<rect key={'bsz' + y} x={226} y={y} width={10} height={4} fill="#f2c200" />)
    els.push(<SignAt key="bsS" code="L3" x={256} y={r.busStop - 46} s={24} />)
  }
  if (r.zebraAt !== undefined) for (let i = 0; i < 8; i++) els.push(<rect key={'z' + i} x={162 + i * 10} y={r.zebraAt - 12} width={6} height={24} fill={LINE} />)
  if (r.speedBump !== undefined) els.push(<rect key="sb" x={roadL} y={r.speedBump - 6} width={roadR - roadL} height={12} fill="#6e5a4c" stroke="#e8e2d0" strokeDasharray="6 6" />)
  ;(r.signs ?? []).forEach((s, i) => els.push(<SignAt key={'rs' + i} code={s.code} x={s.side === 'L' ? 128 : 272} y={s.y} s={28} />))
  if (r.school) els.push(<g key="school"><rect x={300} y={40} width={90} height={110} fill="#c97d4e" rx={3} /><rect x={300} y={160} width={90} height={60} fill="#b8c7a4" /></g>)
  return <g>{els}</g>
}

function MotorwayLayout({ def }: { def: SceneDef }) {
  const m = def.motorway ?? {}
  const lanes = m.lanes ?? 2
  const left = 200 - (lanes === 3 ? 60 : 40)
  const els: JSX.Element[] = []
  els.push(<rect key="bg" width={400} height={400} fill={GRASS} />)
  els.push(<rect key="road" x={left - 8} y={0} width={248 - left + 8} height={400} fill={ASPHALT} />)
  els.push(<rect key="hard" x={248} y={0} width={30} height={400} fill={ASPHALT_DARK} />)
  els.push(<rect key="le" x={left - 4} y={0} width={2} height={400} fill={LINE} />)
  els.push(<rect key="re" x={248} y={0} width={2.5} height={m.merge ? 120 : 400} fill={LINE} />)
  for (let l = 1; l < lanes; l++) for (let y = -10; y < 400; y += 30) els.push(<rect key={'d' + l + y} x={left + l * 40 - 1} y={y} width={2} height={16} fill={LINE} />)
  if (m.merge) {
    els.push(<rect key="mg" x={250} y={120} width={30} height={280} fill={ASPHALT} />)
    for (let y = 130; y < 400; y += 14) els.push(<rect key={'bm' + y} x={247} y={y} width={4} height={8} fill={LINE} />)
    els.push(<polygon key="tip" points="250,120 280,170 280,120" fill={GRASS} />)
    els.push(<rect key="mre" x={280} y={160} width={2} height={240} fill={LINE} />)
  }
  ;(m.signs ?? []).forEach((s, i) => els.push(<SignAt key={'ms' + i} code={s.code} x={300} y={s.y} s={28} />))
  if (m.matrix) {
    els.push(<rect key="gantry" x={left - 10} y={20} width={260 - left + 20} height={6} fill="#5d636b" />)
    m.matrix.forEach((txt, i) => {
      const cx = left + 20 + i * 40
      els.push(<g key={'mx' + i}><rect x={cx - 14} y={6} width={28} height={28} rx={3} fill="#111" />{txt === 'X'
        ? <path d={`M${cx - 8} 12 L${cx + 8} 28 M${cx + 8} 12 L${cx - 8} 28`} stroke="#ff3b30" strokeWidth={3} />
        : txt === '>' ? <path d={`M${cx - 6} 26 L${cx + 6} 14 M${cx + 6} 14 L${cx} 14 M${cx + 6} 14 L${cx + 6} 20`} stroke="#fff" strokeWidth={2.5} fill="none" />
        : <><circle cx={cx} cy={20} r={11} fill="none" stroke="#ff3b30" strokeWidth={2} /><text x={cx} y={24} textAnchor="middle" fontSize={11} fill="#fff" fontWeight={700} fontFamily="Overpass">{txt}</text></>}</g>)
    })
  }
  return <g>{els}</g>
}

function RailLayout({ def }: { def: SceneDef }) {
  const r = def.rail ?? {}
  return (
    <g>
      <rect width={400} height={400} fill={GRASS} />
      <rect x={160} y={0} width={80} height={400} fill={ASPHALT} />
      {for_(-10, 400, 26).map((y) => <rect key={y} x={199} y={y} width={2} height={14} fill={LINE} />)}
      <rect x={0} y={160} width={400} height={80} fill="#8b7d6b" />
      {for_(0, 400, 12).map((x) => <rect key={'s' + x} x={x} y={168} width={6} height={64} fill="#6d5c48" />)}
      <rect x={0} y={180} width={400} height={3} fill="#c8c8c8" /><rect x={0} y={217} width={400} height={3} fill="#c8c8c8" />
      <rect x={160} y={160} width={80} height={80} fill={ASPHALT} opacity={0.85} />
      <rect x={0} y={180} width={400} height={3} fill="#c8c8c8" opacity={0.6} /><rect x={0} y={217} width={400} height={3} fill="#c8c8c8" opacity={0.6} />
      {r.barriers && r.barriers !== 'none' && (
        <g>
          <rect x={244} y={250} width={8} height={8} fill="#333" />
          {r.barriers === 'down'
            ? <rect x={200} y={251} width={48} height={6} fill="#e33" stroke="#fff" strokeDasharray="8 8" />
            : <rect x={245} y={208} width={6} height={46} fill="#e33" stroke="#fff" strokeDasharray="8 8" />}
          <rect x={148} y={142} width={8} height={8} fill="#333" />
          {r.barriers === 'down' && <rect x={152} y={143} width={48} height={6} fill="#e33" stroke="#fff" strokeDasharray="8 8" />}
        </g>
      )}
      <g transform="translate(270 268)">
        <rect x={-14} y={-8} width={28} height={16} rx={3} fill="#1f2226" />
        <circle cx={-7} cy={0} r={4.5} fill={r.lights === 'red' ? '#ff3b30' : '#401010'}>{r.lights === 'red' && <animate attributeName="opacity" values="1;0.2;1" dur="0.9s" repeatCount="indefinite" />}</circle>
        <circle cx={7} cy={0} r={4.5} fill={r.lights === 'red' ? '#401010' : '#ff3b30'} opacity={r.lights === 'red' ? 1 : 0.15}>{r.lights === 'red' && <animate attributeName="opacity" values="0.2;1;0.2" dur="0.9s" repeatCount="indefinite" />}</circle>
        {r.lights === 'white' && <circle cx={0} cy={-14} r={4} fill="#fff"><animate attributeName="opacity" values="1;0.2;1" dur="1.2s" repeatCount="indefinite" /></circle>}
      </g>
      <SignAt code="J11" x={276} y={318} s={26} />
    </g>
  )
}
function for_(a: number, b: number, s: number) { const o: number[] = []; for (let i = a; i < b; i += s) o.push(i); return o }

/* ---------- main component ---------- */

export interface SceneProps {
  def: SceneDef
  /** priority order animation: groups of actor ids that drive simultaneously */
  order?: string[][]
  playing?: boolean
  onFreeze?: () => void
  /** for hazard scenes: when true, animation continues past freezeAt */
  released?: boolean
  youLabel?: string
  className?: string
  replayKey?: number
}

export default function Scene({ def, order, playing, onFreeze, released, youLabel = 'ТЫ', className, replayKey }: SceneProps) {
  const prepared = useMemo(() => prepare(def), [def])
  const [t, setT] = useState(0)
  const raf = useRef<number>()
  const froze = useRef(false)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  useEffect(() => { setT(0); froze.current = false }, [def, replayKey, order, playing])

  useEffect(() => {
    const animated = playing || def.freezeAt !== undefined || prepared.some((p) => p.a.siren || p.a.indicator || p.a.hazard)
    if (!animated) return
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      setT((prev) => {
        let nt = prev + dt
        if (def.freezeAt !== undefined && !released && nt >= def.freezeAt) {
          if (!froze.current) { froze.current = true; setTimeout(() => onFreeze?.(), 0) }
          return def.freezeAt
        }
        const end = def.duration ?? (order ? order.length * 1.6 + 5 : 999)
        if (nt > end && (playing || def.freezeAt !== undefined)) nt = end
        return nt
      })
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => { if (raf.current) cancelAnimationFrame(raf.current) }
  }, [playing, def, released, order, prepared, onFreeze, replayKey])

  const motionT = (playing || def.freezeAt !== undefined) ? (reduce && def.freezeAt === undefined ? 99 : t) : 0
  const blinkT = t

  const actors = prepared.map((p) => {
    const d = distAt(p, motionT, playing ? order : undefined)
    const pos = along(p.pts, p.acc, d)
    // heading: if standing still at the start of a path, use the first segment direction
    return { p, pos }
  })

  const night = def.night || def.road?.night
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label="Схема дорожной ситуации" style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 12, background: '#556' }}>
      {def.layout === 'roundabout' ? <RoundaboutLayout def={def} /> : def.layout === 'road' ? <RoadLayout def={def} /> : def.layout === 'motorway' ? <MotorwayLayout def={def} /> : def.layout === 'rail' ? <RailLayout def={def} /> : <CrossLayout def={def} />}
      {(def.road?.parkedRight ?? []).map((y, i) => <Vehicle key={'pr' + i} a={{ id: 'pr' + i, kind: 'car', color: ['#c7c2b8', '#8a2f2f', '#2d4a6b', '#e6e2da', '#55606b'][i % 5] }} x={252} y={y} ang={0} t={0} youLabel="" />)}
      {(def.road?.parkedLeft ?? []).map((y, i) => <Vehicle key={'pl' + i} a={{ id: 'pl' + i, kind: 'car', color: ['#55606b', '#e6e2da', '#2d4a6b'][i % 3] }} x={148} y={y} ang={180} t={0} youLabel="" />)}
      {actors.filter(({ p }) => !p.a.you).map(({ p, pos }) => <Vehicle key={p.a.id} a={p.a} x={pos.x} y={pos.y} ang={pos.a} t={blinkT} youLabel={youLabel} />)}
      {actors.filter(({ p }) => p.a.you).map(({ p, pos }) => <Vehicle key={p.a.id} a={p.a} x={pos.x} y={pos.y} ang={pos.a} t={blinkT} youLabel={youLabel} />)}
      {night && <rect width={400} height={400} fill="rgba(5,10,30,.42)" pointerEvents="none" />}
      {def.road?.fog && <rect width={400} height={400} fill="rgba(230,232,235,.55)" pointerEvents="none" />}
      {def.road?.rain && <g opacity={0.35}>{for_(0, 400, 16).map((x) => <line key={x} x1={x} y1={0} x2={x - 60} y2={400} stroke="#cfe0ff" strokeWidth={1} strokeDasharray="10 14" />)}</g>}
    </svg>
  )
}
