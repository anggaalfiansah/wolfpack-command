// src/game/scenarios/ScenarioTypes.ts
import type { EntitySystem, StateManager } from '../../engine';
import type { SubmarineGameState } from '../SubmarineGameState';

export interface ScenarioDefinition {
  id: string;
  name: string;
  badge: string;
  title: string;
  description: string;
  instructions: string[];
  setup: (entitySystem: EntitySystem, stateManager: StateManager<SubmarineGameState>) => void;
  checkCompletion?: (state: SubmarineGameState, entitySystem: EntitySystem) => { complete: boolean; victory: boolean; message?: string } | null;
}
