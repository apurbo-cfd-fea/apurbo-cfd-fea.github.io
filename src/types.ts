/** Shapes used by src/data/portfolioData.ts. Edit content there, not here. */

export type ProjectCategory = 'CFD' | 'FEA' | 'CAD & Machine Design' | 'Mechatronics';

/** Live visuals in src/components/motion/projectAnimations/. */
export type AnimationId =
  | 'power-screw'
  | 'pipe-contraction'
  | 'clamped-plate'
  | 'cantilever-beam'
  | 'thin-walled-tube'
  | 'frictional-contact'
  | 'assistive-cart'
  | 'rc-suspension'
  | 'future-thermo-fluids'
  | 'future-composites'
  | 'future-fsi';

export type ResearchIcon = 'thermo' | 'cfd' | 'fea' | 'composite' | 'fsi';

/** Leave any value as "" to keep its slot reserved and muted. */
export interface Attachments {
  report: string;
  cad: string;
  simulation: string;
  presentation: string;
  external: string;
  /** Optional button text for the external link, e.g. "ResearchGate". */
  externalLabel?: string;
}

export interface Project {
  id: string;
  title: string;
  discipline: string;
  category: ProjectCategory;
  summary: string;
  highlights: string[];
  /** Optional measured results. Shown in the detail view only when filled in. */
  results: string[];
  tools: string[];
  /** Live visual above the title. */
  animationId: AnimationId;
  attachments: Attachments;
}

export interface Thesis {
  status: string;
  sectionTitle: string;
  topic: string;
  summary: string;
  fiberA: string;
  fiberB: string;
  matrix: string;
  supervisorName: string;
  supervisorDistinction: string;
  /** "" keeps the link muted. */
  supervisorProfileUrl: string;
  recognitionUrl: string;
}

export interface PlannedProject {
  id: string;
  title: string;
  description: string;
  /** Live visual above the title. */
  animationId: AnimationId;
  attachments: Attachments;
}

export interface Experience {
  role: string;
  organization: string;
  /** "" shows a muted "Dates to be added". */
  dates: string;
  points: string[];
  isVisible: boolean;
}

export interface Education {
  period: string;
  degree: string;
  institution: string;
  results: { label: string; value: string }[];
}

export interface Certification {
  name: string;
  /** Credential verification URL. "" keeps the badge without a link. */
  verifyUrl: string;
  /** Shown in monospace with a copy button. "" or missing hides the row. */
  credentialId?: string;
}

export interface Portfolio {
  site: { title: string; description: string };
  profile: {
    name: string;
    role: string;
    focus: string;
    affiliation: string;
    location: string;
    summary: string;
    /** The only photo on the site, 1:1. */
    profileImageUrl: string;
    cvUrl: string;
  };
  metrics: { value: string; label: string }[];
  ticker: { heroLabel: string; footerLabel: string; showFooterTicker: boolean; items: string[] };
  researchInterests: { icon: ResearchIcon; title: string; note: string }[];
  thesis: Thesis;
  projects: Project[];
  plannedProjects: PlannedProject[];
  goal: { title: string; text: string };
  experience: Experience[];
  education: Education[];
  award: string;
  certifications: Certification[];
  languages: { name: string; level: string }[];
  skills: { group: string; items: string[] }[];
  contact: { email: string; linkedin: string; researchGate: string; github: string };
}
