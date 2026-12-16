import type { ReactNode } from 'react';

export type TheoryPillarId =
  | 'mechanics'
  | 'time-domain'
  | 'stability'
  | 'frequency-modern';

export interface TheoryPillarMeta {
  id: TheoryPillarId;
  order: string;
  title: string;
  description: string;
}

export const THEORY_PILLARS: TheoryPillarMeta[] = [
  {
    id: 'mechanics',
    order: 'Pillar I',
    title: 'Analytical Mechanics & Modeling',
    description:
      'Generalized coordinates, Euler–Lagrange equations, state-space linearization, normal modes, and damping structure.',
  },
  {
    id: 'time-domain',
    order: 'Pillar II',
    title: 'Laplace, Block Diagrams & Time Domain',
    description:
      'Differential equations to s-domain transfer functions, block-diagram reduction, Mason gain, second-order transients, and PID control.',
  },
  {
    id: 'stability',
    order: 'Pillar III',
    title: 'Algebraic & S-Plane Stability',
    description:
      'Routh–Hurwitz tabular stability testing with singular row rules, and Evans Root Locus branch construction.',
  },
  {
    id: 'frequency-modern',
    order: 'Pillar IV',
    title: 'Frequency Domain & State-Space Properties',
    description:
      'Bode magnitude-phase asymptotes, Nyquist encirclement stability, M-circles, and Kalman controllability and observability.',
  },
];

export interface SimulatorLink {
  label: string;
  description: string;
  to: string;
}

export interface SystemUsageTag {
  id: string;
  label: string;
  to: string;
}

export interface TheoryModule {
  id: string;
  number: string;
  pillar: TheoryPillarId;
  title: string;
  summary: string;
  readingMin: number;
  usedInSystems: SystemUsageTag[];
  examples: SimulatorLink[];
  renderContent: () => ReactNode;
}
