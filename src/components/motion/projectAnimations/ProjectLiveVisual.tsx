import type { AnimationId } from '../../../types';
import { PHYSICS } from '../physicsConfig';
import { createAssistiveCart } from './assistiveCart';
import { createCantileverBeam } from './cantileverBeam';
import { createClampedPlate } from './clampedPlate';
import { createFrictionalContact } from './frictionalContact';
import { createFutureComposites } from './futureComposites';
import { createFutureFsi } from './futureFsi';
import { createFutureThermoFluids } from './futureThermoFluids';
import type { CreateVisual, StageSettings } from './kit';
import { LiveCanvas } from './LiveCanvas';
import { createPipeContraction } from './pipeContraction';
import { createPowerScrew } from './powerScrew';
import { createRcSuspension } from './rcSuspension';
import { createThinWalledTube } from './thinWalledTube';

interface Entry {
  create: CreateVisual;
  tag: string;
  /** Read out by screen readers. */
  label: string;
}

const VISUALS: Record<AnimationId, Entry> = {
  'power-screw': {
    create: createPowerScrew,
    tag: 'LIVE · MACHINE DESIGN',
    label: 'Animated diagram: an Acme-thread power screw turning through a nut cut open to show the loaded thread flanks.',
  },
  'pipe-contraction': {
    create: createPipeContraction,
    tag: 'LIVE · CFD',
    label: 'Animated diagram: flow speeding up through a gradual pipe contraction while its pressure falls.',
  },
  'clamped-plate': {
    create: createClampedPlate,
    tag: 'LIVE · FEA',
    label: 'Animated diagram: a rectangular plate mesh, clamped on all four edges, deflecting under uniform pressure.',
  },
  'cantilever-beam': {
    create: createCantileverBeam,
    tag: 'LIVE · NONLINEAR FEA',
    label: 'Animated diagram: a cantilever beam bending past yield, with its load-deflection curve.',
  },
  'thin-walled-tube': {
    create: createThinWalledTube,
    tag: 'LIVE · FEA',
    label: 'Animated diagram: a thin-walled tube under tension and torsion, half shell elements and half solid elements.',
  },
  'frictional-contact': {
    create: createFrictionalContact,
    tag: 'LIVE · CONTACT FEA',
    label: 'Animated diagram: a block sliding on a fixed plate, with contact pressure and friction at the interface.',
  },
  'assistive-cart': {
    create: createAssistiveCart,
    tag: 'LIVE · MECHATRONICS',
    label: 'Animated diagram: an assistive cart following a person over a slope, with its tilt reading and PWM signal.',
  },
  'rc-suspension': {
    create: createRcSuspension,
    tag: 'KINEMATICS',
    label: 'Animated diagram: a wheel, trailing arm and coil-over spring riding over bumps while the chassis stays steady.',
  },
  'future-thermo-fluids': {
    create: createFutureThermoFluids,
    tag: 'LIVE · HEAT TRANSFER',
    label: 'Animated diagram: cross-flow over a heated plate with a growing thermal boundary layer and rising plumes.',
  },
  'future-composites': {
    create: createFutureComposites,
    tag: 'LIVE · LAMINATE',
    label: 'Animated diagram: a four-ply laminate with fibres at 0, +45, -45 and 90 degrees, opening and closing.',
  },
  'future-fsi': {
    create: createFutureFsi,
    tag: 'LIVE · FSI',
    label: 'Animated diagram: a flexible flap fluttering behind a bluff body and shedding alternating vortices.',
  },
};

const { enabled, speed, reaction, speedOf } = PHYSICS.projectVisuals;

/** Built once, so the canvases never restart when React renders again. */
const SETTINGS = Object.fromEntries(
  Object.keys(VISUALS).map((id) => [
    id,
    { enabled, reaction, speed: speed * (speedOf[id as AnimationId] ?? 1) },
  ]),
) as Record<AnimationId, StageSettings>;

/** 16:9 live visual for a project or planned-research card, and for the detail view. */
export function ProjectLiveVisual({ id, className = '' }: { id: AnimationId; className?: string }) {
  const { create, tag, label } = VISUALS[id];
  return (
    <LiveCanvas
      create={create}
      settings={SETTINGS[id]}
      tag={tag}
      label={label}
      className={`aspect-video ${className}`}
    />
  );
}
