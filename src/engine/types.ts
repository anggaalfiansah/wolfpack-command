// src/engine/types.ts
import type { StateManager } from './StateManager';
import type { EventBus } from './EventBus';
import type { Camera } from './Camera';
import type { Entity } from './EntitySystem';

export interface IComponent {
  readonly type: string;
}

export interface SystemContext {
  state: StateManager<any>;
  events: EventBus;
  spawnEntity?: (ent: Entity) => void;
  playSound?: (soundId: string) => void;
  dt: number;
}

export interface ISystem {
  readonly id: string;
  readonly requiredComponents: string[];
  update(entities: Entity[], dt: number, context: SystemContext): void;
}

export interface IRenderLayer {
  readonly id: string;
  readonly order: number;
  render(ctx: CanvasRenderingContext2D, camera: Camera, state: any, entities?: Entity[]): void;
}
