// src/game/scenarios/index.ts
export * from './ScenarioTypes';
export { NavigationDrill } from './NavigationDrill';
export { ObstacleCourse } from './ObstacleCourse';
export { SonarTraining } from './SonarTraining';
export { TorpedoSchool } from './TorpedoSchool';
export { ConvoyIntercept } from './ConvoyIntercept';
export { WolfpackAssault } from './WolfpackAssault';

import { NavigationDrill } from './NavigationDrill';
import { ObstacleCourse } from './ObstacleCourse';
import { SonarTraining } from './SonarTraining';
import { TorpedoSchool } from './TorpedoSchool';
import { ConvoyIntercept } from './ConvoyIntercept';
import { WolfpackAssault } from './WolfpackAssault';
import type { ScenarioDefinition } from './ScenarioTypes';

export const ALL_SCENARIOS: ScenarioDefinition[] = [
  NavigationDrill,
  ObstacleCourse,
  SonarTraining,
  TorpedoSchool,
  ConvoyIntercept,
  WolfpackAssault,
];

export function getScenarioById(id: string): ScenarioDefinition {
  return ALL_SCENARIOS.find(s => s.id === id) || WolfpackAssault;
}
