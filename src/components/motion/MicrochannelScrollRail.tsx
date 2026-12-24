import { motion, useScroll, useSpring, useTransform, useVelocity, type MotionValue } from 'framer-motion';
import { useCallback, useEffect, useRef } from 'react';
import type { SectionId } from '../../lib/sections';
import { PHYSICS } from './physicsConfig';
import { smoothstep, useCanvasScene, type Scene } from './useCanvasScene';

const {
  enabled,
  reSensitivity,
  laminarBelow,
  turbulentAbove,
  profileBow,
  velocitySpring,
  eddies,
  clickPulse,
} = PHYSICS.scrollRail;

/** One chamber per waypoint. The last one is a tank that keeps filling to the page end. */
const CHAMBERS: { id: SectionId; label: string }[] = [
  { id: 'hero', label: 'Overview' }, //       inlet nozzle
  { id: 'research', label: 'Research' }, //   heater coil
  { id: 'thesis', label: 'Thesis' }, //       two fibres merging into one
  { id: 'projects', label: 'Projects' }, //   Venturi throat
  { id: 'planned', label: 'Roadmap' }, //     ±45° ply baffle
  { id: 'experience', label: 'Experience' }, // radiator fins
  { id: 'credentials', label: 'Credentials' }, // outlet reservoir
];

/** Position of each fitting in the list above. */
const COIL = 1;
const MERGE = 2;
const THROAT = 3;
const BAFFLE = 4;
const FINS = 5;
const TANK = 6;

/** Channel geometry inside the 56px rail, in px. */
const TOP = 34;
const BOTTOM = 26;
const CENTER = 40;
const BORE = 7;
/** Where a section stops under the sticky navbar. Matches scroll-padding-top. */
const LANDING = 72;

const chamberY = (index: number, height: number) =>
  TOP + ((height - TOP - BOTTOM) * index) / CHAMBERS.length;

/** 1 at the centre of a chamber, easing to 0 at `reach`. */
const hump = (offset: number, reach: number) =>
  Math.abs(offset) < reach ? Math.cos((Math.PI * offset) / (2 * reach)) ** 2 : 0;

/** Half the channel's width at height y: nozzle, throat, chamber and tank shape the pipe. */
function halfWidth(y: number, height: number): number {
  const fromThroat = y - chamberY(THROAT, height);
  return (
    BORE +
    5 * (1 - smoothstep(0, 24, y - TOP)) -
    4.4 * hump(fromThroat, fromThroat < 0 ? 16 : 32) +
    3.5 * hump(y - chamberY(MERGE, height), 24) +
    3.5 * hump(y - chamberY(BAFFLE, height), 20) +
    5 * smoothstep(0, 16, y - chamberY(TANK, height))
  );
}

interface RailFeed {
  scroll: MotionValue<number>;
  speed: MotionValue<number>;
  readout: { box: HTMLElement | null; value: HTMLElement | null; regime: HTMLElement | null };
  /** Chamber names and their centres, which make way for the readout. */
  labels: { element: HTMLElement; y: number }[];
  pulses: { from: number; age: number }[];
  /** Scroll position of each chamber, then the page end. */
  stops: number[];
}

function createRail(feed: RailFeed): Scene {
  const dots: { x: number; y: number; vx: number; vy: number; age: number }[] = [];
  let pipe = new Path2D();
  let builtFor = 0;
  let debt = 0;
  let shown = 0;

  const build = (height: number) => {
    builtFor = height;
    pipe = new Path2D();
    const end = height - BOTTOM;
    for (let y = TOP; y <= end - 4; y += 2) pipe.lineTo(CENTER + halfWidth(y, height), y);
    pipe.quadraticCurveTo(CENTER + halfWidth(end, height), end, CENTER, end);
    pipe.quadraticCurveTo(CENTER - halfWidth(end, height), end, CENTER - halfWidth(end, height), end - 4);
    for (let y = end - 4; y >= TOP; y -= 2) pipe.lineTo(CENTER - halfWidth(y, height), y);
    pipe.closePath();
  };

  /** Each stretch of page fills exactly one stretch of channel. */
  const frontAt = (scroll: number, height: number) => {
    const { stops } = feed;
    for (let i = 0; i < CHAMBERS.length; i++) {
      if (scroll <= stops[i + 1] || i === CHAMBERS.length - 1) {
        const length = Math.max(1, stops[i + 1] - stops[i]);
        const share = Math.max(0, Math.min(1, (scroll - stops[i]) / length));
        const from = chamberY(i, height);
        return Math.max(TOP + 5, from + (chamberY(i + 1, height) - from) * share);
      }
    }
    return TOP + 5;
  };

  return ({ paint, height, dt, still, tone }) => {
    if (builtFor !== height) build(height);
    const velocity = still ? 0 : feed.speed.get();
    const reynolds = Math.abs(velocity) * reSensitivity;
    const direction = velocity < 0 ? -1 : 1;
    const front = frontAt(feed.scroll.get(), height);
    const bore = halfWidth(front, height);

    // Laminar flow is a parabola, 1 - r². Turbulent flow follows the flatter 1/7 power law.
    const turbulence = smoothstep(laminarBelow, turbulentAbove, reynolds);
    const bow = direction * profileBow * (1 - Math.exp(-reynolds / 700));
    const surface = (r: number) => {
      const laminar = 1 - r * r;
      const plug = (1 - Math.min(1, Math.abs(r))) ** (1 / 7);
      return front + bow * (laminar + (plug - laminar) * turbulence - 0.5) + 1.2 * r * r;
    };
    const near = (y: number, reach: number) => Math.exp(-(((front - y) / reach) ** 2));

    // Heater glow sits behind the glass.
    const coilY = chamberY(COIL, height);
    const coilHeat = Math.max(near(coilY, 44), front > coilY ? 0.3 : 0);
    const warm = paint.createRadialGradient(CENTER, coilY, 0, CENTER, coilY, 30);
    warm.addColorStop(0, `rgba(${tone.heat}, ${0.3 * coilHeat})`);
    warm.addColorStop(1, `rgba(${tone.heat}, 0)`);
    paint.fillStyle = warm;
    paint.fillRect(0, coilY - 32, 56, 64);

    paint.save();
    paint.clip(pipe);
    paint.fillStyle = `rgba(${tone.graphite}, 0.12)`;
    paint.fillRect(0, 0, 56, height);

    // The column runs cool from the inlet, warm after the heater, cooler after the fins.
    const share = (y: number) => Math.max(0, Math.min(1, y / height));
    const column = paint.createLinearGradient(0, 0, 0, height);
    column.addColorStop(0, `rgba(${tone.heat}, 0.42)`);
    column.addColorStop(share(coilY - 20), `rgba(${tone.heat}, 0.42)`);
    column.addColorStop(share(coilY + 26), `rgba(${tone.heat}, 0.8)`);
    column.addColorStop(share(chamberY(FINS, height) - 22), `rgba(${tone.heat}, 0.8)`);
    column.addColorStop(share(chamberY(FINS, height) + 26), `rgba(${tone.heat}, 0.58)`);
    column.addColorStop(1, `rgba(${tone.heat}, 0.58)`);
    paint.beginPath();
    paint.moveTo(CENTER - 16, 0);
    paint.lineTo(CENTER + 16, 0);
    paint.lineTo(CENTER + 16, surface(1));
    for (let i = 0; i <= 20; i++) {
      const r = 1 - i / 10;
      paint.lineTo(CENTER + r * bore, surface(r));
    }
    paint.lineTo(CENTER - 16, surface(-1));
    paint.closePath();
    paint.fillStyle = column;
    paint.fill();

    // Luminous tracer riding the centreline, just behind the front.
    const slug = surface(0) - direction * 3;
    const glow = paint.createRadialGradient(CENTER, slug, 0, CENTER, slug, 18);
    glow.addColorStop(0, `rgba(${tone.pulse}, 0.85)`);
    glow.addColorStop(0.3, `rgba(${tone.heat}, 0.45)`);
    glow.addColorStop(1, `rgba(${tone.heat}, 0)`);
    paint.fillStyle = glow;
    paint.fillRect(CENTER - 18, slug - 18, 36, 36);

    // Velocity vectors from a flat reference line out to the live profile.
    const strength = Math.min(1, Math.abs(bow) / profileBow);
    if (strength > 0.04) {
      const base = front - direction * profileBow * 0.95;
      paint.strokeStyle = `rgba(10, 10, 10, ${0.75 * strength})`;
      paint.lineWidth = 0.9;
      paint.beginPath();
      for (const r of [-0.72, -0.36, 0, 0.36, 0.72]) {
        paint.moveTo(CENTER + r * bore, base);
        paint.lineTo(CENTER + r * bore, surface(r));
      }
      paint.stroke();
    }
    paint.beginPath();
    for (let i = 0; i <= 20; i++) paint.lineTo(CENTER + (i / 10 - 1) * bore, surface(i / 10 - 1));
    paint.strokeStyle = `rgba(${tone.core}, 0.95)`;
    paint.lineWidth = 1.3;
    paint.stroke();

    // Eddies shed behind the tracer once the flow is turbulent.
    if (eddies && turbulence > 0.35) {
      debt += dt * 46 * turbulence;
      while (debt > 1) {
        debt--;
        const side = Math.random() < 0.5 ? -1 : 1;
        dots.push({
          x: CENTER + side * bore * (0.25 + 0.5 * Math.random()),
          y: front - direction * (6 + 8 * Math.random()),
          vx: side * -14 * Math.random(),
          vy: -direction * (24 + 50 * Math.random()),
          age: 0,
        });
      }
    }
    for (let i = dots.length - 1; i >= 0; i--) {
      const dot = dots[i];
      dot.age += dt;
      if (dot.age > 0.7) {
        dots.splice(i, 1);
        continue;
      }
      dot.x += (dot.vx + 26 * Math.sin(dot.age * 18 + dot.vy)) * dt;
      dot.y += dot.vy * dt;
      paint.fillStyle = `rgba(${tone.core}, ${0.8 * (1 - dot.age / 0.7)})`;
      paint.beginPath();
      paint.arc(dot.x, dot.y, 1.1, 0, 7);
      paint.fill();
    }

    // Pressure waves leave the clicked chamber in both directions.
    for (let i = feed.pulses.length - 1; i >= 0; i--) {
      const pulse = feed.pulses[i];
      pulse.age += dt;
      if (pulse.age > 0.9) {
        feed.pulses.splice(i, 1);
        continue;
      }
      const origin = chamberY(pulse.from, height) + (pulse.from === TANK ? 12 : 0);
      for (const way of [-1, 1]) {
        const y = origin + way * pulse.age * height * 0.95;
        const wave = paint.createRadialGradient(CENTER, y, 0, CENTER, y, 26);
        wave.addColorStop(0, `rgba(${tone.pulse}, ${0.9 * (1 - pulse.age / 0.9)})`);
        wave.addColorStop(1, `rgba(${tone.heat}, 0)`);
        paint.fillStyle = wave;
        paint.fillRect(CENTER - 16, y - 26, 32, 52);
      }
    }

    // Two fibres, one graphite and one amber, twisting into a single hybrid tow.
    const mergeY = chamberY(MERGE, height);
    const passed = front > mergeY - 18;
    paint.lineWidth = 1.7;
    for (const half of [0, 1]) {
      for (const strand of [0, 1]) {
        paint.beginPath();
        for (let i = 0; i <= 30; i++) {
          const share = i / 30;
          const turn = share * Math.PI * 3 + strand * Math.PI;
          const inFront = Math.cos(turn) >= 0;
          const point = [CENTER + 7.5 * (1 - 0.72 * share) * Math.sin(turn), mergeY - 18 + 36 * share] as const;
          // The strand behind is drawn first, so the twist reads as over and under.
          if (inFront === (half === 1)) paint.lineTo(...point);
          else paint.moveTo(...point);
        }
        paint.strokeStyle = strand
          ? passed ? `rgba(10, 10, 10, 0.85)` : `rgba(${tone.graphite}, 1)`
          : passed ? `rgba(${tone.core}, 0.95)` : `rgba(${tone.line}, 0.6)`;
        paint.stroke();
      }
    }

    // ±45° ply baffle.
    const plyY = chamberY(BAFFLE, height);
    const plyHeat = near(plyY, 34);
    paint.lineWidth = 0.9;
    paint.strokeStyle =
      front > plyY - 14 ? `rgba(10, 10, 10, ${0.55 + 0.35 * plyHeat})` : `rgba(${tone.graphite}, 0.9)`;
    paint.beginPath();
    for (let i = -4; i <= 4; i++) {
      const way = i % 2 ? 1 : -1;
      paint.moveTo(CENTER - 11, plyY + i * 4 - way * 11);
      paint.lineTo(CENTER + 11, plyY + i * 4 + way * 11);
    }
    paint.save();
    paint.clip(clipBand(plyY - 15, plyY + 15));
    paint.stroke();
    paint.restore();
    paint.restore();

    // Glass walls, then the fittings mounted on them.
    paint.lineWidth = 1;
    paint.strokeStyle = `rgba(${tone.graphite}, 0.95)`;
    paint.stroke(pipe);

    const fitting = (y: number, reach: number) => {
      const lit = Math.max(near(y, reach), front > y ? 0.35 : 0);
      return lit > 0.02 ? `rgba(${tone.line}, ${0.25 + 0.7 * lit})` : `rgba(${tone.graphite}, 0.9)`;
    };

    paint.strokeStyle = fitting(TOP, 40);
    paint.beginPath();
    paint.ellipse(CENTER, TOP, halfWidth(TOP, height), 3, 0, 0, 7);
    paint.stroke();

    paint.strokeStyle = fitting(coilY, 40);
    paint.lineWidth = 1.2;
    paint.beginPath();
    for (let i = 0; i <= 90; i++) {
      const turn = (i / 90) * 5 * Math.PI * 2;
      paint.lineTo(CENTER + 11.5 * Math.cos(turn), coilY - 17 + (34 * i) / 90 + 1.6 * Math.sin(turn));
    }
    paint.stroke();

    const throatY = chamberY(THROAT, height);
    const squeeze = near(throatY, 30);
    if (squeeze > 0.03) {
      paint.save();
      paint.clip(clipBand(throatY - 16, throatY + 32));
      paint.strokeStyle = `rgba(${tone.line}, ${squeeze})`;
      paint.lineWidth = 1.4;
      paint.stroke(pipe);
      paint.restore();
    }

    const finY = chamberY(FINS, height);
    paint.strokeStyle = fitting(finY, 36);
    paint.lineWidth = 1.2;
    paint.beginPath();
    for (let i = -3; i <= 3; i++) {
      for (const side of [-1, 1]) {
        paint.moveTo(CENTER + side * (BORE + 1), finY + i * 5);
        paint.lineTo(CENTER + side * 13.5, finY + i * 5);
      }
    }
    paint.stroke();

    // The readout is written straight to the DOM and fades when the page is still.
    const { box, value, regime } = feed.readout;
    if (box && value && regime) {
      shown += ((reynolds > 25 ? 1 : 0) - shown) * (1 - Math.exp(-dt * (reynolds > 25 ? 14 : 3)));
      box.style.opacity = String(shown);
      const y = Math.max(28, Math.min(height - 40, front));
      box.style.transform = `translate3d(0, ${y}px, 0) translateY(-50%)`;
      for (const label of feed.labels) {
        label.element.style.opacity = Math.abs(label.y - y) < 54 ? String(1 - shown) : '';
      }
      if (reynolds > 25) {
        value.textContent = String(Math.round(reynolds / 10) * 10);
        regime.textContent =
          reynolds < laminarBelow ? 'LAM' : reynolds < turbulentAbove ? 'TRN' : 'TRB';
      }
    }

    return (
      reynolds > 1 ||
      shown > 0.01 ||
      dots.length > 0 ||
      feed.pulses.length > 0 ||
      Math.abs(feed.scroll.getVelocity()) > 1
    );
  };
}

function clipBand(from: number, to: number): Path2D {
  const band = new Path2D();
  band.rect(0, from, 56, to - from);
  return band;
}

/**
 * Glass microchannel in its own 56px column on the right edge (see `railGutter`).
 * Scrolling pumps the fluid: the front shows the live velocity profile, each chamber is a
 * link to its section. Smaller screens get a thin bar along the top instead.
 */
export function MicrochannelScrollRail() {
  if (!enabled) return null;
  return (
    <>
      <ThermalBar />
      <Rail />
    </>
  );
}

/** Space the page keeps free for the rail, so it never covers content. */
export const railGutter = enabled ? 'lg:pr-14' : '';

function Rail() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rail = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const value = useRef<HTMLSpanElement>(null);
  const regime = useRef<HTMLSpanElement>(null);

  const { scrollY } = useScroll();
  const scroll = useSpring(scrollY, { stiffness: 420, damping: 46 });
  const speed = useSpring(useVelocity(scrollY), velocitySpring);
  const feed = useRef<RailFeed>({
    scroll,
    speed,
    readout: { box: null, value: null, regime: null },
    labels: [],
    pulses: [],
    stops: [0, 1, 2, 3, 4, 5, 6, 7],
  });

  const wake = useCanvasScene(canvas, useCallback(() => createRail(feed.current), []));

  useEffect(() => {
    feed.current.readout = { box: box.current, value: value.current, regime: regime.current };

    // Page height changes with the project filter, images and fonts.
    const measure = () => {
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const tops = CHAMBERS.map(({ id }, index) => {
        const section = document.getElementById(id);
        if (!index || !section) return 0;
        return Math.min(end, section.getBoundingClientRect().top + window.scrollY - LANDING);
      });
      feed.current.stops = [...tops, end];
      feed.current.labels = [...(rail.current?.querySelectorAll('a') ?? [])].map((element) => ({
        element,
        y: element.offsetTop,
      }));
      wake();
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(document.body);
    if (rail.current) sizes.observe(rail.current);
    const stopWaking = [scroll.on('change', wake), speed.on('change', wake)];
    return () => {
      sizes.disconnect();
      stopWaking.forEach((stop) => stop());
    };
  }, [scroll, speed, wake]);

  const pulse = (from: number) => {
    if (!clickPulse) return;
    feed.current.pulses.push({ from, age: 0 });
    wake();
  };

  return (
    <nav
      ref={rail}
      aria-label="Section waypoints"
      className="fixed inset-y-0 right-0 z-30 hidden w-14 border-l border-line bg-bg lg:block"
    >
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      {CHAMBERS.map(({ id, label }, index) => (
        <a
          key={id}
          href={index ? `#${id}` : '#top'}
          onClick={() => pulse(index)}
          className="group absolute inset-x-0 flex h-20 -translate-y-1/2 items-center pl-1.5 text-muted transition-colors hover:text-accent"
          style={{
            top: `calc(${TOP}px + (100% - ${TOP + BOTTOM}px) * ${(index === TANK ? TANK + 0.5 : index) / CHAMBERS.length}${index ? '' : ' + 14px'})`,
          }}
        >
          <span className="font-mono text-[0.5625rem] leading-none font-medium tracking-wide uppercase [writing-mode:vertical-rl]">
            {label}
          </span>
        </a>
      ))}
      <div
        ref={box}
        aria-hidden
        className="pointer-events-none absolute top-0 left-px w-6.5 bg-bg py-1 text-center font-mono text-[0.5625rem] leading-[1.3] font-bold text-accent opacity-0"
      >
        <span className="block text-muted">Re</span>
        <span ref={value} className="block" />
        <span ref={regime} className="block text-muted" />
      </div>
    </nav>
  );
}

/** Phones and tablets: a 3px warm column with a rounded front, along the top edge. */
function ThermalBar() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.0005 });
  const x = useTransform(progress, (share) => `${(share - 1) * 100}%`);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] overflow-clip lg:hidden">
      <motion.div
        className="h-full rounded-r-full bg-[linear-gradient(90deg,rgb(var(--heat-rgb)/0.45),var(--heat)_70%,var(--heat-front))]"
        style={{ x }}
      />
    </div>
  );
}
