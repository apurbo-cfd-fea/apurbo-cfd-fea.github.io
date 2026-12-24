import { useScroll, type MotionValue } from 'framer-motion';
import { useMemo, useRef } from 'react';
import { canvasTheme } from './canvasTheme';
import { PHYSICS } from './physicsConfig';
import {
  arrow,
  clamp,
  glow,
  ink,
  trace,
  view,
  WIDTH,
  type CreateVisual,
  type Point,
  type VisualFrame,
} from './projectAnimations/kit';
import { LiveCanvas } from './projectAnimations/LiveCanvas';
import { ease, smoothstep } from './useCanvasScene';

const settings = PHYSICS.thesis;
const { tows, explodeHeight, tiltDegrees, matrixGlow, junctionGlow } = settings;

/** Half the panel's side, the tow spacing and how far a tow rises over its neighbour. */
const PANEL = 120;
const PITCH = (PANEL * 2) / tows;
const CRIMP = 4;
/** Length of loose fibre feeding in from each side. */
const FEED = 170;

interface Names {
  fiberA: string;
  fiberB: string;
  matrix: string;
}

/** Tow number k, counted from the panel's back edge. */
const place = (k: number) => -PANEL + (k + 0.5) * PITCH;
const sign = (k: number) => (k % 2 ? -1 : 1);

interface Layout {
  cx: number;
  cy: number;
  scale: number;
  /** 0 woven together, 1 fully apart. */
  apart: number;
  feed: boolean;
}

function drawPanel(frame: VisualFrame, { cx, cy, scale, apart, feed }: Layout) {
  const { c, t, on, x: px, y: py, line, height } = frame;
  const tilt = (tiltDegrees * Math.PI) / 180;
  const camera = view(
    Math.PI / 4 + on * (px / WIDTH - 0.5) * 2 * tilt,
    0.6 - on * (py / height - 0.5) * tilt,
    cx,
    cy,
    scale,
  );
  const lift = explodeHeight * apart;
  const crimp = CRIMP * (1 - 0.85 * apart);

  /** Point on a tow. Fibre A runs along x, fibre B along y, and they mirror each other. */
  const tow = (isA: boolean, k: number, s: number): Point => {
    const woven = (isA ? 1 : -1) * crimp * sign(k) * Math.cos((Math.PI * (s - place(0))) / PITCH);
    const loose = Math.max(0, -PANEL - s);
    const free = 1 - Math.exp(-loose / 34);
    const ripple = Math.sin(s * 0.052 - t * 2.1 + k * (isA ? 0.8 : 1.1));
    const z =
      woven * (1 - free) +
      free * (5.5 * ripple + 40 * smoothstep(0, FEED, loose)) +
      (isA ? lift : -lift) * (1 - 0.8 * free);
    const across = place(k) * (1 + 0.1 * free) + free * 3 * Math.cos(s * 0.04 - t * 1.6 + k);
    return isA ? camera.at(s, across, z) : camera.at(across, s, z);
  };

  const [aUnder, bUnder, aOver, bOver, aLoose, bLoose] = Array.from({ length: 6 }, () => new Path2D());
  for (let k = 0; k < tows; k++) {
    for (const isA of [true, false]) {
      for (let j = 0; j < tows; j++) {
        // Once the plies part, fibre A is simply above fibre B everywhere.
        const over = isA ? lift + sign(k + j) * crimp > 0 : -lift - sign(k + j) * crimp > 0;
        const from = -PANEL + j * PITCH;
        const points = [0, 1, 2, 3, 4].map((q) => tow(isA, k, from + (q / 4) * PITCH));
        trace(isA ? (over ? aOver : aUnder) : over ? bOver : bUnder, points);
      }
      if (feed) {
        const points: Point[] = [];
        for (let s = -PANEL - FEED; s <= -PANEL + 1; s += 9.5) points.push(tow(isA, k, Math.min(s, -PANEL + 0.5)));
        points.push(tow(isA, k, -PANEL + 1));
        trace(isA ? aLoose : bLoose, points);
      }
    }
  }

  const width = ((PITCH * 0.5) / 0.81) * scale;
  const strand = (path: Path2D, isA: boolean, alpha = 1) => {
    c.globalAlpha = alpha;
    c.lineCap = 'butt';
    const colours = isA ? canvasTheme.current.fiberA : canvasTheme.current.fiberB;
    [width + 2.6, width, width * 0.62, width * 0.18].forEach((w, i) => {
      c.lineWidth = w;
      c.strokeStyle = colours[i];
      c.stroke(path);
    });
    c.lineCap = 'round';
    c.globalAlpha = 1;
  };

  /** Resin: thin at the back where fibre enters, full at the front, with a wave running through. */
  const resin = (z: number, strength: number) => {
    if (strength < 0.01) return;
    const corners = [
      camera.at(-PANEL, -PANEL, z),
      camera.at(PANEL, -PANEL, z),
      camera.at(PANEL, PANEL, z),
      camera.at(-PANEL, PANEL, z),
    ];
    const film = c.createLinearGradient(0, corners[0][1], 0, corners[2][1]);
    const wave = ((t * 0.2) % 1.5) - 0.25;
    const { resin: base, resinCrest } = canvasTheme.current;
    for (let i = 0; i <= 12; i++) {
      const s = i / 12;
      const crest = Math.exp(-(((s - wave) / 0.11) ** 2));
      const colour = base.map((value, k) => value + (resinCrest[k] - value) * crest).join(', ');
      film.addColorStop(s, `rgba(${colour}, ${clamp((0.06 + 0.2 * s + 0.24 * crest) * matrixGlow * strength)})`);
    }
    c.beginPath();
    trace(c, corners, true);
    c.fillStyle = film;
    c.fill();
    line(1.1);
    c.strokeStyle = ink('heat', 0.5 * strength);
    c.stroke();
  };
  const edges = (top: number, bottom: number, strength: number) => {
    for (const [p, q] of [
      [[PANEL, -PANEL], [PANEL, PANEL]],
      [[-PANEL, PANEL], [PANEL, PANEL]],
    ]) {
      c.beginPath();
      trace(c, [camera.at(p[0], p[1], top), camera.at(q[0], q[1], top), camera.at(q[0], q[1], bottom), camera.at(p[0], p[1], bottom)], true);
      c.fillStyle = `rgba(${canvasTheme.current.resinEdge}, ${0.62 * strength})`;
      c.fill();
      line(0.9);
      c.strokeStyle = ink('heat', 0.42 * strength);
      c.stroke();
    }
  };

  if (feed) {
    strand(aLoose, true, 1 - 0.86 * apart);
    strand(bLoose, false, 1 - 0.86 * apart);
  }
  // The film moves from around the weave to between the plies as they part.
  const between = smoothstep(0.04, 0.3, apart);
  strand(bUnder, false);
  if (apart < 0.09) strand(aUnder, true);
  else strand(bOver, false);
  if (between > 0) {
    edges(3, -3, between);
    resin(3, between * 1.7);
  }
  if (apart >= 0.09) strand(aUnder, true);
  else strand(bOver, false);
  strand(aOver, true);
  if (between < 1) {
    edges(CRIMP + 3, -CRIMP - 4, 1 - between);
    resin(CRIMP + 3, 1 - between);
  }

  // Load passes from fibre to fibre at the junctions.
  const together = 1 - smoothstep(0, 0.4, apart);
  const front = ((t * 0.3) % 1.5) * 1.8 - 1.25;
  for (let i = 0; i < tows; i++) {
    for (let j = 0; j < tows; j++) {
      const s = (place(i) + place(j)) / (2 * PANEL);
      const [jx, jy] = camera.at(place(j), place(i), lift + CRIMP);
      const passing = together * 0.6 * Math.exp(-(((s - front) / 0.17) ** 2));
      const near = on * 0.85 * Math.exp(-((jx - px) ** 2 + ((jy - py) * 1.5) ** 2) / 2100);
      const strength = (passing + near) * junctionGlow;
      if (strength < 0.05) continue;
      glow(c, jx, jy, 15 * scale, clamp(strength));
      c.fillStyle = ink('spark', clamp(strength));
      c.beginPath();
      c.arc(jx, jy, 1.7 * scale, 0, 7);
      c.fill();
    }
  }

  // Load arrows travel over the sheet and pull on its two free edges.
  if (feed && together > 0.02) {
    line(1.7);
    for (let i = 0; i < 6; i++) {
      const share = (((t * 0.26 + i * 0.37) % 1) + 1) % 1;
      const lane = [-0.62, 0.05, 0.66][i % 3] * PANEL;
      const s = -PANEL * 0.55 + share * PANEL * 1.42;
      const alongA = i < 3;
      const at = (q: number) => (alongA ? camera.at(q, lane, CRIMP + 9) : camera.at(lane, q, CRIMP + 9));
      arrow(c, ...at(s), ...at(s + 24), ink('core', 0.95 * together * Math.sin(share * Math.PI)), 7);
    }
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    line(2);
    for (const side of [-0.55, 0, 0.55]) {
      const colour = ink('heat', together * (0.45 + 0.5 * pulse));
      const reach = PANEL + 30 + 7 * pulse;
      arrow(c, ...camera.at(PANEL + 9, side * PANEL, 0), ...camera.at(reach, side * PANEL, 0), colour, 8);
      arrow(c, ...camera.at(side * PANEL, PANEL + 9, 0), ...camera.at(side * PANEL, reach, 0), colour, 8);
    }
  }
  return camera;
}

function createHybrid(progress: MotionValue<number>, names: Names): CreateVisual {
  return () => {
    let apart = 0;
    return (frame) => {
      const { c, height, dt, still, line, label } = frame;
      const layers = [names.fiberA + ' Ply', names.matrix + ' Interface', names.fiberB + ' Ply'];

      /** Layer names beside the right-hand corner, pulled in when the text is large. */
      const nameLayers = (camera: ReturnType<typeof view>, alpha: number, edge: number) => {
        c.font = '500 11px "JetBrains Mono Variable", monospace';
        layers.forEach((text, i) => {
          const [x, y] = camera.at(PANEL, -PANEL * 0.55, (1 - i) * explodeHeight * (still ? 1 : apart));
          const start = Math.min(x + 44, edge - c.measureText(text).width - 4);
          c.fillStyle = ink('bg', 0.8 * alpha);
          c.fillRect(start - 4, y - 10, c.measureText(text).width + 8, 20);
          line(1);
          c.strokeStyle = ink(i === 0 ? 'soft' : 'heat', 0.8 * alpha);
          c.beginPath();
          trace(c, [[x + 3, y], [Math.max(x + 3, start - 6), y]]);
          c.stroke();
          label(text, start, y, { tone: i === 0 ? 'pale' : 'heat', alpha });
        });
      };

      if (still) {
        const middle = height / 2;
        const open = drawPanel(frame, { cx: 178, cy: middle, scale: 0.86, apart: 1, feed: false });
        nameLayers(open, 1, 470);
        line(2);
        arrow(c, 388, middle + 108, 434, middle + 108, ink('pale'), 10);
        drawPanel(frame, { cx: 552, cy: middle + 98, scale: 0.44, apart: 0, feed: false });
        label('HYBRID COMPOSITE', 624, middle + 154, { tone: 'heat', align: 'right' });
        return;
      }

      // Opens while the frame crosses the middle of the screen, and closes before it leaves.
      const p = progress.get();
      apart = ease(apart, smoothstep(0.45, 0.53, p) * (1 - smoothstep(0.63, 0.76, p)), dt, 7);
      const camera = drawPanel(frame, { cx: WIDTH / 2, cy: height / 2 + 24 - 20 * apart, scale: 1, apart, feed: true });

      const fade = 1 - smoothstep(0.1, 0.5, apart);
      if (fade > 0.01) {
        const [ax, ay] = camera.at(-PANEL - 92, PANEL + 34, 0);
        const [bx, by] = camera.at(PANEL + 34, -PANEL - 92, 0);
        label(names.fiberA, ax, ay, { align: 'center', tone: 'pale', alpha: fade, size: 12 });
        label(names.fiberB, bx, by, { align: 'center', tone: 'heat', alpha: fade, size: 12 });
        label('HYBRID COMPOSITE', WIDTH / 2, height - 20, { align: 'center', tone: 'pale', alpha: fade });
      }
      const named = smoothstep(0.4, 0.8, apart);
      if (named > 0.01) nameLayers(camera, named, WIDTH - 8);
    };
  };
}

/**
 * Two fibres weaving into one hybrid sheet. Scrolling past parts it into its layers and
 * closes it again; the pointer tilts it and lights the nearest junctions.
 */
export function HybridCompositeCanvas({ fiberA, fiberB, matrix }: Names) {
  const box = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: box, offset: ['start end', 'end start'] });
  const create = useMemo(
    () => createHybrid(scrollYProgress, { fiberA, fiberB, matrix }),
    [scrollYProgress, fiberA, fiberB, matrix],
  );

  return (
    <div ref={box} className="relative">
      <LiveCanvas
        create={create}
        settings={settings}
        tag="LIVE · HYBRID WEAVE"
        label={`Animated diagram: ${fiberA} and ${fiberB} weaving together inside a ${matrix.toLowerCase()} layer to form one hybrid composite sheet.`}
        className="aspect-[4/3] rounded-sm border border-line-strong sm:aspect-video"
      />
    </div>
  );
}
