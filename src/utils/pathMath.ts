export interface Point {
  x: number;
  y: number;
}

export interface SampledPoint extends Point {
  angle: number;
  dist: number;
}

interface CubicSegment {
  p0: Point;
  p1: Point;
  p2: Point;
  p3: Point;
}

/**
 * Extended sweeping adventure route across the 1200x675 Voyage to Fluency archipelago:
 * Designed with generous arc length (~2250px) so 32, 42, or 52 spots all breathe cleanly!
 * Starts at Port Zero pier -> loops through harbor bay -> winds across open turquoise sea ->
 * climbs past Lighthouse Island -> crosses the wooden bridge -> loops around Emerald Forest Island ->
 * crosses to Golden Beach -> climbs up to Fluency Castle!
 */
const ROUTE_SEGMENTS: CubicSegment[] = [
  // 1. Port Zero Pier -> curve out east over harbor cove -> loop north-east into upper bay
  {
    p0: { x: 205, y: 222 },
    p1: { x: 300, y: 225 },
    p2: { x: 430, y: 120 },
    p3: { x: 425, y: 235 },
  },
  // 2. Dip back south-west toward the sunny lower harbor reef
  {
    p0: { x: 425, y: 235 },
    p1: { x: 420, y: 345 },
    p2: { x: 175, y: 285 },
    p3: { x: 195, y: 395 },
  },
  // 3. Sweep wide south-east across the sunlit turquoise lagoon (clear of compass rose)
  {
    p0: { x: 195, y: 395 },
    p1: { x: 215, y: 505 },
    p2: { x: 390, y: 618 },
    p3: { x: 525, y: 535 },
  },
  // 4. Sail north-east past the lighthouse headland toward the wooden bridge
  {
    p0: { x: 525, y: 535 },
    p1: { x: 645, y: 460 },
    p2: { x: 550, y: 325 },
    p3: { x: 660, y: 258 },
  },
  // 5. Cross straight over the wooden bridge onto the emerald forest island & sweep north-east
  {
    p0: { x: 660, y: 258 },
    p1: { x: 760, y: 198 },
    p2: { x: 965, y: 155 },
    p3: { x: 1005, y: 265 },
  },
  // 6. Loop around the eastern cove back west across the channel toward Fluency Beach
  {
    p0: { x: 1005, y: 265 },
    p1: { x: 1045, y: 375 },
    p2: { x: 680, y: 415 },
    p3: { x: 705, y: 525 },
  },
  // 7. Sweep across the wide golden beach up to Fluency Castle!
  {
    p0: { x: 705, y: 525 },
    p1: { x: 730, y: 625 },
    p2: { x: 1040, y: 605 },
    p3: { x: 1002, y: 452 },
  },
];

function evalCubic(seg: CubicSegment, t: number): Point {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: mt3 * seg.p0.x + 3 * mt2 * t * seg.p1.x + 3 * mt * t2 * seg.p2.x + t3 * seg.p3.x,
    y: mt3 * seg.p0.y + 3 * mt2 * t * seg.p1.y + 3 * mt * t2 * seg.p2.y + t3 * seg.p3.y,
  };
}

function evalCubicTangent(seg: CubicSegment, t: number): Point {
  const mt = 1 - t;
  return {
    x:
      3 * mt * mt * (seg.p1.x - seg.p0.x) +
      6 * mt * t * (seg.p2.x - seg.p1.x) +
      3 * t * t * (seg.p3.x - seg.p2.x),
    y:
      3 * mt * mt * (seg.p1.y - seg.p0.y) +
      6 * mt * t * (seg.p2.y - seg.p1.y) +
      3 * t * t * (seg.p3.y - seg.p2.y),
  };
}

export function getFullRouteSvgPath(): string {
  const first = ROUTE_SEGMENTS[0].p0;
  const parts = [`M ${first.x} ${first.y}`];
  for (const seg of ROUTE_SEGMENTS) {
    parts.push(`C ${seg.p1.x} ${seg.p1.y}, ${seg.p2.x} ${seg.p2.y}, ${seg.p3.x} ${seg.p3.y}`);
  }
  return parts.join(' ');
}

function buildDenseSamples(stepsPerSeg = 140): SampledPoint[] {
  const samples: SampledPoint[] = [];
  let totalDist = 0;
  let prev: Point | null = null;

  for (let s = 0; s < ROUTE_SEGMENTS.length; s++) {
    const seg = ROUTE_SEGMENTS[s];
    const startStep = s === 0 ? 0 : 1;
    for (let i = startStep; i <= stepsPerSeg; i++) {
      const t = i / stepsPerSeg;
      const pt = evalCubic(seg, t);
      const tan = evalCubicTangent(seg, t);
      const angle = Math.atan2(tan.y, tan.x);
      if (prev) {
        totalDist += Math.hypot(pt.x - prev.x, pt.y - prev.y);
      }
      samples.push({ x: pt.x, y: pt.y, angle, dist: totalDist });
      prev = pt;
    }
  }
  return samples;
}

const DENSE_SAMPLES = buildDenseSamples(150);
const TOTAL_ROUTE_LENGTH = DENSE_SAMPLES[DENSE_SAMPLES.length - 1].dist;

export function sampleAtDistance(targetDist: number): SampledPoint {
  const clamped = Math.max(0, Math.min(TOTAL_ROUTE_LENGTH, targetDist));
  let lo = 0;
  let hi = DENSE_SAMPLES.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (DENSE_SAMPLES[mid].dist <= clamped) lo = mid;
    else hi = mid;
  }
  const a = DENSE_SAMPLES[lo];
  const b = DENSE_SAMPLES[hi];
  const span = b.dist - a.dist || 1;
  const frac = (clamped - a.dist) / span;
  return {
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
    angle: a.angle,
    dist: clamped,
  };
}

export interface TileGeometry {
  index: number;
  center: SampledPoint;
  ribbonPath: string;
}

export function buildBoardGeometry(tileCount: number, halfWidth = 22): TileGeometry[] {
  const result: TileGeometry[] = [];
  const stepDist = TOTAL_ROUTE_LENGTH / Math.max(1, tileCount - 1);

  for (let i = 0; i < tileCount; i++) {
    const centerDist = i * stepDist;
    const center = sampleAtDistance(centerDist);

    const startDist = Math.max(0, centerDist - stepDist * 0.5);
    const endDist = Math.min(TOTAL_ROUTE_LENGTH, centerDist + stepDist * 0.5);

    const subSteps = 8;
    const leftEdge: Point[] = [];
    const rightEdge: Point[] = [];

    for (let k = 0; k <= subSteps; k++) {
      const d = startDist + ((endDist - startDist) * k) / subSteps;
      const p = sampleAtDistance(d);
      const nx = -Math.sin(p.angle);
      const ny = Math.cos(p.angle);
      leftEdge.push({ x: p.x + nx * halfWidth, y: p.y + ny * halfWidth });
      rightEdge.push({ x: p.x - nx * halfWidth, y: p.y - ny * halfWidth });
    }

    const polyPoints = [...leftEdge, ...rightEdge.reverse()];
    const ribbonPath =
      polyPoints
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(' ') + ' Z';

    result.push({
      index: i,
      center,
      ribbonPath,
    });
  }

  return result;
}
