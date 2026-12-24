/**
 * SINGLE SOURCE OF TRUTH: every word, link and file on the site lives here.
 *
 * The only photo is your profile picture (profile.profileImageUrl). Projects, thesis and
 * planned research draw themselves: `animationId` picks the live visual on each card.
 *
 * Files
 *   Local file : drop it in public/assets/files/, then write its path without "public/", e.g. 'assets/files/report.pdf'
 *                resolveAssetUrl() in lib/assets.ts makes it work on localhost and on GitHub Pages.
 *   Online file: paste the full URL, e.g. 'https://drive.google.com/...'
 *   Not ready  : leave '' and the reserved slot stays in place, muted.
 *
 * Exact filenames and sizes are listed in ASSETS_GUIDE.md.
 */
import type { Attachments, Portfolio, Project } from '../types';

const RESEARCHGATE_URL = 'https://www.researchgate.net/profile/Md-Islam-2427';

/** Five empty slots. Used by cards that have no files yet. */
const noFiles: Attachments = {
  report: '',
  cad: '',
  simulation: '',
  presentation: '',
  external: '',
};

/* ------------------------------------------------------------------ */
/* Completed projects                                                  */
/* ------------------------------------------------------------------ */

const projects: Project[] = [
  {
    id: 'power-screw',
    title: 'Power Screw Design for a Heavy-Duty Tensile Testing Machine',
    discipline: 'Machine Design / IDP',
    category: 'CAD & Machine Design',
    summary:
      'Designed a heavy-duty Acme-thread power screw in SOLIDWORKS for high-load tensile testing applications.',
    highlights: [
      'Analytical and FEA-based checks covering stress, buckling, and fatigue.',
      'Checks on self-locking, efficiency, and thread/nut requirements.',
    ],
    results: [], // e.g. ['Factor of safety in buckling: ...', 'Screw efficiency: ... %']
    tools: ['SOLIDWORKS', 'FEA', 'Analytical Design'],
    animationId: 'power-screw',
    attachments: {
      ...noFiles,
      external:
        'https://www.researchgate.net/publication/415807825_Power_Screw_Design_for_a_Heavy-Duty_Tensile_Testing_Machine_-_A_Machine_Design_Project',
      externalLabel: 'ResearchGate',
    },
  },
  {
    id: 'pipe-contraction',
    title:
      'CFD Analysis & Theoretical Verification of Friction Factor in a Gradual Pipe Contraction',
    discipline: 'ANSYS Fluent / CFD',
    category: 'CFD',
    summary:
      'Modeled internal turbulent flow through a gradual pipe contraction and evaluated pressure-drop and friction-factor behavior.',
    highlights: [
      'Compared numerical results with established theoretical correlations.',
      'Assessed mesh sensitivity for verification.',
    ],
    results: [],
    tools: ['ANSYS Fluent', 'CFD', 'Mesh Sensitivity'],
    animationId: 'pipe-contraction',
    attachments: {
      ...noFiles,
      external:
        'https://www.researchgate.net/publication/401254079_CFD_Analysis_and_Theoretical_Validation_of_Friction_Factor_in_a_Gradual_Pipe_Contraction',
      externalLabel: 'ResearchGate',
    },
  },
  {
    id: 'clamped-plate',
    title: 'Finite Element Analysis of a Fully Clamped Rectangular Plate Under Uniform Pressure',
    discipline: 'ANSYS Mechanical / Analytical Verification',
    category: 'FEA',
    summary:
      'Analyzed a fully clamped rectangular plate using classical plate theory and ANSYS finite element analysis.',
    highlights: [
      'Performed mesh sensitivity with stress and deformation checks.',
      'Compared analytical and numerical yield-pressure predictions.',
    ],
    results: [],
    tools: ['ANSYS Mechanical', 'Classical Plate Theory', 'Mesh Sensitivity'],
    animationId: 'clamped-plate',
    attachments: {
      ...noFiles,
      report: '', // FEA PDF, once uploaded: 'assets/files/clamped-plate-fea.pdf'
    },
  },
  {
    id: 'cantilever-beam',
    title: 'Nonlinear FEA & Failure Load Verification of a Cantilever Beam',
    discipline: 'ANSYS Mechanical',
    category: 'FEA',
    summary:
      'Performed nonlinear finite element analysis to evaluate deformation, stress development, and failure behavior of a cantilever beam.',
    highlights: [
      'Verified predicted failure load through analytical calculations and simulation results.',
    ],
    results: [],
    tools: ['ANSYS Mechanical', 'Nonlinear FEA', 'Analytical Verification'],
    animationId: 'cantilever-beam',
    attachments: {
      ...noFiles,
      report: '', // Drive link of the FEA PDF
    },
  },
  {
    id: 'thin-walled-tube',
    title: 'Comparative Stress Analysis of a Thin-Walled Tube Under Combined Loading',
    discipline: 'ANSYS Mechanical',
    category: 'FEA',
    summary:
      'Solved a fixed steel tube under bending and torsion three ways: hand calculation, shell elements, and 3D solid elements.',
    highlights: [
      'Loads: 300 N transverse force and 100 N·m torque at the free end.',
      'Tube: 950 mm long, 100 mm mean diameter, 1.5 mm wall, structural steel.',
      'Refined the shell mesh from 20 mm to 5 mm; the last step changed von Mises stress by 0.60%.',
    ],
    results: [
      'Von Mises stress: 20.702 MPa by theory, 20.740 MPa shell, 20.727 MPa solid.',
      'Bending stress: 19.353 MPa by theory, 19.392 MPa shell, 19.402 MPa solid.',
      'Torsional shear stress: 4.244 MPa by theory, 4.247 MPa shell, 4.246 MPa solid.',
      'All FEA stresses are within 0.3% of theory, compared 190 mm from the fixed end.',
      'The shell model needed 11,970 elements against 15,280 for the solid model, so it suits this tube better.',
    ],
    tools: ['ANSYS Mechanical', 'Shell Elements', '3D Solid Elements'],
    animationId: 'thin-walled-tube',
    attachments: {
      ...noFiles,
      report: 'https://drive.google.com/file/d/1BBLKLdI4z9BWg8GqP9sOGYhqfp3qsC3y/view?usp=sharing',
    },
  },
  {
    id: 'frictional-contact',
    title: 'Nonlinear Frictional Contact Analysis of a Sliding Block on a Fixed Plate',
    discipline: 'ANSYS Static Structural',
    category: 'FEA',
    summary:
      'Modeled nonlinear frictional contact as a block slides forward and back over a fixed plate under a constant vertical load.',
    highlights: [
      'Loading: 170 N vertical force and a 4.10 mm stroke out and back over 8 s, in 10 substeps.',
      'Block: 2.00 × 1.825 × 4.32 mm. Plate: 6.60 × 2.25 × 0.54 mm. Mesh size: 0.25 mm.',
      'Tracked friction reaction, deformation, and stress as the sliding direction reverses.',
    ],
    results: [
      'Friction reaction: 34.53 N in ANSYS against 34.0 N from a first-order hand check (μ = 0.20), a 1.55% difference.',
      'Von Mises stress: 108.5 MPa at the final state, with a transient peak near 149.7 MPa.',
      'Maximum deformation at the final state: 0.00092 mm.',
    ],
    tools: ['ANSYS Static Structural', 'Nonlinear Contact', 'FEA'],
    animationId: 'frictional-contact',
    attachments: {
      ...noFiles,
      report: 'https://drive.google.com/file/d/1LpncN82JHmlGAJa94wSxjf3kdoHIi3Ch/view?usp=sharing',
    },
  },
  {
    id: 'assistive-cart',
    title: 'Smart Assistive Cart with Autonomous Follow & Adaptive PWM Braking',
    discipline: 'Arduino / MPU6050 IMU',
    category: 'Mechatronics',
    summary:
      'Developed an assistive cart using Arduino, MPU6050 IMU, ultrasonic sensing, motor drivers, and PWM control.',
    highlights: [
      'Implemented human-following and slope-adaptive assistance.',
      'Implemented braking logic for controlled movement.',
    ],
    results: [],
    tools: ['Arduino', 'MPU6050 IMU', 'Ultrasonic Sensing', 'PWM Control'],
    animationId: 'assistive-cart',
    attachments: {
      ...noFiles,
      external:
        'https://www.researchgate.net/publication/403703588_Smart_Assistive_Cart_with_Autonomous_Follow_and_Adaptive_PWM_Braking_System',
      externalLabel: 'ResearchGate',
    },
  },
  {
    id: 'novacruze',
    title: 'NovaCruze - RC Car with Suspension System',
    discipline: 'SOLIDWORKS',
    category: 'CAD & Machine Design',
    summary: 'Designed and assembled an RC car suspension system in SOLIDWORKS.',
    highlights: [
      'Performed assembly validation of the suspension system.',
      'Ran a motion study to evaluate suspension movement and mechanical behavior.',
    ],
    results: [],
    tools: ['SOLIDWORKS', 'Assembly', 'Motion Study'],
    animationId: 'rc-suspension',
    attachments: { ...noFiles },
  },
];

/* ------------------------------------------------------------------ */
/* Everything else                                                     */
/* ------------------------------------------------------------------ */

export const portfolio: Portfolio = {
  /** Browser tab title and search/social description. */
  site: {
    title: 'Md. Apurbo Islam | Mechanical Engineering',
    description:
      'Mechanical Engineering undergraduate at AUST, Dhaka. CFD, FEA, CAD and rapid prototyping projects, research interests and planned research.',
  },

  profile: {
    name: 'Md. Apurbo Islam',
    role: 'Mechanical Engineering Undergraduate',
    focus: 'CFD, FEA, CAD & Rapid Prototyping',
    affiliation: 'Ahsanullah University of Science and Technology (AUST), Dhaka, Bangladesh',
    location: 'Dhaka, Bangladesh',
    summary:
      'Mechanical Engineering undergraduate at Ahsanullah University of Science and Technology (AUST) with hands-on experience in Computational Fluid Dynamics, Finite Element Analysis, CAD, additive manufacturing, rapid prototyping, and electromechanical systems. CSWP certified with practical experience translating engineering concepts into simulation-ready and prototype-ready designs.',
    profileImageUrl: 'assets/images/profile.webp', // background removed, so it suits both themes
    cvUrl: '', // 'assets/files/Md-Apurbo-Islam-CV.pdf'
  },

  metrics: [
    { value: '3.70 / 4.00', label: 'CGPA' },
    { value: String(projects.length), label: 'Completed Projects' },
    { value: 'CSWP', label: 'Certified' },
    { value: 'Freelance', label: 'CFD & FEA Simulation' },
  ],

  ticker: {
    heroLabel: 'LIVE FOCUS //',
    footerLabel: 'CAE & CAD //',
    showFooterTicker: true,
    items: [
      'ANSYS FLUENT',
      'ANSYS MECHANICAL',
      'SOLIDWORKS CSWP',
      'CFD',
      'FEA',
      'FSI',
      'THERMO-FLUIDS',
      'COMPOSITE MATERIALS',
      'MESH SENSITIVITY',
      'SHEET METAL DESIGN',
      'RAPID PROTOTYPING',
      'FDM 3D PRINTING',
      'MATLAB',
      'ARDUINO & IMU',
    ],
  },

  researchInterests: [
    {
      icon: 'thermo',
      title: 'Thermo-Fluids',
      note: 'Heat transfer and fluid flow, and how each one shapes the other.',
    },
    {
      icon: 'cfd',
      title: 'Computational Fluid Dynamics (CFD)',
      note: 'Internal turbulent flow, pressure drop, and mesh-verified simulation.',
    },
    {
      icon: 'fea',
      title: 'Finite Element Analysis (FEA)',
      note: 'Nonlinear, contact, and failure analysis checked against theory.',
    },
    {
      icon: 'composite',
      title: 'Composite Materials',
      note: 'Composite structures and their thermomechanical behavior.',
    },
    {
      icon: 'fsi',
      title: 'Fluid-Structure Interaction (FSI)',
      note: 'Coupled CFD–FEA where flow loads and deformation interact.',
    },
  ],

  /** Undergraduate thesis. The three material names also label the live visual. */
  thesis: {
    status: 'ONGOING THESIS',
    sectionTitle: 'Undergraduate Thesis',
    topic: 'Hybrid Fiber Composite Materials',
    summary:
      'Currently conducting undergraduate thesis research on developing a hybrid composite material by combining two distinct fibers, studying its overall structural and mechanical behavior.',
    fiberA: 'Fiber A', // the graphite fiber in the visual
    fiberB: 'Fiber B', // the amber fiber in the visual
    matrix: 'Matrix',
    supervisorName: 'Dr. Md. Zillur Rahman',
    supervisorDistinction: "World's Top 2% Scientist",
    supervisorProfileUrl: 'https://www.researchgate.net/profile/Dr-Rahman-19',
    recognitionUrl: '', // full URL that shows the Top 2% listing
  },

  projects,

  plannedProjects: [
    {
      id: 'planned-thermo-fluids',
      title: 'Thermo-Fluids & Heat Transfer Research',
      description:
        'Reserved for upcoming CFD heat-transfer augmentation and thermo-fluid optimization research.',
      animationId: 'future-thermo-fluids',
      attachments: { ...noFiles },
    },
    {
      id: 'planned-composites',
      title: 'Composite Materials Investigation',
      description:
        'Reserved for upcoming composite structures, thermomechanical behavior, or experimental/FEA analysis.',
      animationId: 'future-composites',
      attachments: { ...noFiles },
    },
    {
      id: 'planned-fsi',
      title: 'Fluid-Structure Interaction (FSI) Simulation',
      description:
        'Reserved for upcoming coupled CFD–FEA multiphase or structural interaction studies.',
      animationId: 'future-fsi',
      attachments: { ...noFiles },
    },
  ],

  goal: {
    title: 'Academic & career goal',
    text: 'Advanced graduate research (M.Sc.) and engineering roles focused on Thermo-Fluids, CFD, FEA, Composite Materials, and FSI.',
  },

  /** Set isVisible to false to hide a role without deleting it. */
  experience: [
    {
      role: 'Mechanical Designer & Operations Head',
      organization: 'Print Anything 3D.BD',
      dates: 'May 2021 – June 2026',
      points: [
        'Led 3D-printing and rapid-prototyping operations supporting design-to-prototype workflows and production coordination.',
        'Designed prototype-ready parts and functional components for FDM manufacturing using PLA+, ABS, PETG, and TPU.',
        'Managed material selection, slicing, print preparation, dimensional accuracy, quality control, and customer design iterations.',
      ],
      isVisible: true,
    },
    {
      role: 'CAD Mentor',
      organization: 'CAD Forge Studio',
      dates: 'August 2024 – June 2025',
      points: [
        'Mentored 50+ students in SOLIDWORKS across parametric modeling, assemblies, drafting, design intent, and engineering drawing standards.',
      ],
      isVisible: true,
    },
    {
      role: 'R&D Sub-Executive',
      organization: 'AUST Robotics Club',
      dates: '', // e.g. 'January 2024 – December 2024'
      points: [
        'Contributed to robotics R&D activities involving sensors, microcontrollers, electromechanical prototyping, and technical problem-solving.',
      ],
      isVisible: true,
    },
    {
      role: 'Sales & Product Development Executive',
      organization: 'RANS Leather',
      dates: '', // e.g. 'January 2023 – June 2023'
      points: [
        'Supported product sourcing, product development, supplier coordination, and customer-oriented sales execution for leather goods.',
      ],
      isVisible: true,
    },
  ],

  education: [
    {
      period: '2023–2027',
      degree: 'B.Sc. in Mechanical Engineering',
      institution: 'Ahsanullah University of Science and Technology (AUST)',
      results: [{ label: 'CGPA', value: '3.70 / 4.00' }],
    },
    {
      period: '2020–2022',
      degree: 'Higher Secondary Certificate (HSC)',
      institution: 'National Ideal College',
      results: [
        { label: 'GPA', value: '5.00 / 5.00' },
        { label: 'PCM', value: '90%' },
      ],
    },
    {
      period: '2018–2020',
      degree: 'Secondary School Certificate (SSC)',
      institution: 'Motijheel Model School and College',
      results: [{ label: 'GPA', value: '5.00 / 5.00' }],
    },
  ],

  award: 'Full Free Tuition Award for Excellent Academic Performance',

  certifications: [
    {
      name: 'Certified SOLIDWORKS Professional (CSWP)',
      verifyUrl: 'https://3dexperience.virtualtester.com/#certvalidate',
      credentialId: 'C-BUST2HLGYD',
    },
    {
      name: 'SOLIDWORKS Sheet Metal Professional',
      verifyUrl: 'https://3dexperience.virtualtester.com/#certvalidate',
      credentialId: 'C-BUST2HLGYD', // TODO: double-check if Sheet Metal uses a distinct Credential ID
    },
    { name: 'Six Sigma Yellow Belt', verifyUrl: '' },
  ],

  languages: [
    { name: 'Bengali', level: 'Native' },
    { name: 'English', level: 'Advanced' },
  ],

  skills: [
    {
      group: 'CAD / Design',
      items: [
        'SOLIDWORKS',
        'AutoCAD',
        'Autodesk Fusion 360',
        'Tinkercad',
        'Engineering Drawing',
        'Assembly & Motion Study',
      ],
    },
    {
      group: 'CAE / Simulation',
      items: [
        'ANSYS Mechanical',
        'ANSYS Fluent',
        'FEA',
        'CFD',
        'Mesh Sensitivity & Convergence Analysis',
      ],
    },
    {
      group: 'Engineering / Computing',
      items: ['MATLAB', 'Microsoft Project', 'Microsoft Office', 'Technical Documentation'],
    },
    {
      group: 'Manufacturing',
      items: ['FDM 3D Printing', 'Cura 3D', 'Rapid Prototyping', 'PLA+', 'ABS', 'PETG', 'TPU'],
    },
    {
      group: 'Design / Graphics',
      items: ['Adobe Photoshop', 'Adobe Illustrator'],
    },
  ],

  contact: {
    email: 'apurboaustme@gmail.com',
    linkedin: 'https://www.linkedin.com/in/md-apurbo-islam-pa3d/',
    researchGate: RESEARCHGATE_URL,
    github: '', // 'https://github.com/your-username'
  },
};
