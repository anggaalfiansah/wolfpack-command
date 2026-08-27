// src/engine/index.ts

// Core abstractions
export * from './types';
export { EventBus } from './EventBus';
export { StateManager } from './StateManager';
export { GameLoop } from './GameLoop';
export { Entity, EntitySystem } from './EntitySystem';
export { Camera } from './Camera';
export { RenderPipeline } from './RenderPipeline';
export { PhysicsModule, type CollisionEvent } from './PhysicsModule';
export { AudioManager, type SoundDefinition, type SoundGenerator } from './AudioManager';
export { InputManager, type ActionCallback, type ActionBinding } from './InputManager';
export { WorldGenerator, type SpawnRule, type FormationRule } from './WorldGenerator';

// Components
export { PositionComponent } from './components/Position';
export { MovementComponent } from './components/Movement';
export { HealthComponent } from './components/Health';
export { WeaponsComponent } from './components/Weapons';
export { AIStateComponent } from './components/AIState';
export { RenderableComponent } from './components/Renderable';
export { CollisionComponent } from './components/Collision';
export { SonarComponent } from './components/Sonar';
