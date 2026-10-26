// Geometry for top-down traffic scenes. Canvas is 400x400, centre (200,200).
// Right-hand traffic. Arms: S (bottom), W (left), N (top), E (right).
// Base paths are defined for an actor coming FROM the south arm (driving north)
// and rotated clockwise by quarter turns for the other arms.

export type Arm = 'S' | 'W' | 'N' | 'E'
export type Move = 'straight' | 'left' | 'right' | 'stop' | 'uturn'
export type Pt = [number, number]

const C = 200
export const ROT: Record<Arm, number> = { S: 0, W: 1, N: 2, E: 3 }

export function rot(p: Pt, k: number): Pt {
  let [x, y] = [p[0] - C, p[1] - C]
  for (let i = 0; i < ((k % 4) + 4) % 4; i++) [x, y] = [-y, x]
  return [x + C, y + C]
}

function quad(a: Pt, c: Pt, b: Pt, n = 14): Pt[] {
  const out: Pt[] = []
  for (let i = 1; i <= n; i++) {
    const t = i / n
    out.push([
      (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
      (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
    ])
  }
  return out
}

export type Lane = 'road' | 'cycle' | 'sidewalk'

// x offset of the lane centre for an actor approaching from S (driving north)
export function laneX(lane: Lane): number {
  return lane === 'cycle' ? 254 : lane === 'sidewalk' ? 272 : 220
}

/** Distance (in px) between the stop point and the intersection edge is fixed;
 *  `queue` moves the actor further back. */
export function crossPath(arm: Arm, move: Move, lane: Lane = 'road', queue = 0, start = 0, stopExtra = 0): Pt[] {
  const x = laneX(lane)
  const stopY = (lane === 'road' ? 274 : 270) + queue * 46 + stopExtra
  const startY = Math.max(stopY + 10, 430 + queue * 46) - start
  let pts: Pt[] = [[x, startY], [x, stopY]]
  if (lane !== 'road') {
    // bikes / pedestrians: we only support straight on paths and simple turns
    if (move === 'straight' || move === 'stop') pts.push([x, -40])
    else if (move === 'right') { pts.push([x, 262]); pts.push(...quad([x, 262], [x, 254], [x + 8, 254])); pts.push([440, 254]) }
    else { pts.push([x, 150]); pts.push(...quad([x, 150], [x, 146], [x - 8, 146])); pts.push([-40, 146]) }
  } else if (move === 'straight' || move === 'stop') {
    pts.push([220, -40])
  } else if (move === 'right') {
    pts.push([220, 244]); pts.push(...quad([220, 244], [220, 220], [244, 220])); pts.push([440, 220])
  } else if (move === 'left') {
    pts.push([220, 240]); pts.push(...quad([220, 240], [220, 180], [160, 180], 20)); pts.push([-40, 180])
  } else {
    pts.push([220, 220]); pts.push(...quad([220, 220], [220, 170], [200, 170], 10)); pts.push(...quad([200, 170], [180, 170], [180, 220], 10)); pts.push([180, 440])
  }
  return pts.map((p) => rot(p, ROT[arm]))
}

export const RING_R = 56
export function roundaboutPath(arm: Arm, move: Move, queue = 0, start = 0): Pt[] {
  const stopY = 292 + queue * 46
  const pts: Pt[] = [[220, Math.max(stopY + 10, 430 + queue * 46) - start], [220, stopY]]
  const startA = 62
  const endA = move === 'right' ? 28 : move === 'straight' ? -62 : move === 'left' ? -152 : -242
  pts.push([220, 262])
  for (let a = startA; a >= endA; a -= 4) {
    const r = (a * Math.PI) / 180
    pts.push([C + RING_R * Math.cos(r), C + RING_R * Math.sin(r)])
  }
  // leave the ring onto the outgoing lane
  const exitByMove: Record<string, Pt[]> = {
    right: [[262, 220], [440, 220]],
    straight: [[220, 138], [220, -40]],
    left: [[138, 180], [-40, 180]],
    uturn: [[180, 262], [180, 440]],
  }
  pts.push(...(exitByMove[move] ?? exitByMove.straight))
  return pts.map((p) => rot(p, ROT[arm]))
}

export function polyLength(pts: Pt[]): number[] {
  const acc = [0]
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  return acc
}

/** position + heading (deg, 0 = north/up) at distance d along the polyline */
export function along(pts: Pt[], acc: number[], d: number): { x: number; y: number; a: number } {
  const total = acc[acc.length - 1]
  d = Math.max(0, Math.min(total, d))
  let i = 1
  while (i < acc.length - 1 && acc[i] < d) i++
  const seg = acc[i] - acc[i - 1] || 1
  const t = (d - acc[i - 1]) / seg
  const [x0, y0] = pts[i - 1]
  const [x1, y1] = pts[i]
  // heading: look slightly ahead for smoothness
  const a = (Math.atan2(x1 - x0, -(y1 - y0)) * 180) / Math.PI
  return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, a }
}
