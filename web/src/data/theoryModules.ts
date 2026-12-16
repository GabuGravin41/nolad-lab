import { PILLAR_1_MODULES } from './theoryPillar1';
import { PILLAR_2_MODULES } from './theoryPillar2';
import { PILLAR_3_MODULES } from './theoryPillar3';
import { PILLAR_4_MODULES } from './theoryPillar4';
import type { TheoryModule } from './theoryTypes';

export { THEORY_PILLARS, type TheoryModule, type TheoryPillarId } from './theoryTypes';

export const THEORY_MODULES: TheoryModule[] = [
  ...PILLAR_1_MODULES,
  ...PILLAR_2_MODULES,
  ...PILLAR_3_MODULES,
  ...PILLAR_4_MODULES,
];

export function getTheoryModule(id: string | undefined): TheoryModule | undefined {
  if (!id) return undefined;
  return THEORY_MODULES.find((m) => m.id === id);
}
