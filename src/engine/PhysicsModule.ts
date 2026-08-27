// src/engine/PhysicsModule.ts
import { PositionComponent } from './components/Position';
import { MovementComponent } from './components/Movement';
import { CollisionComponent } from './components/Collision';
import type { Entity } from './EntitySystem';

export interface CollisionEvent {
  entityA: Entity;
  entityB: Entity;
  distance: number;
  overlap: number;
  normalX: number;
  normalY: number;
}

export class PhysicsModule {
  public worldSize: number = 6000;
  public speedScale: number = 0.06;

  constructor(worldSize: number = 6000, speedScale: number = 0.06) {
    this.worldSize = worldSize;
    this.speedScale = speedScale;
  }

  updateMovement(entity: Entity, _dt?: number, speedScaleMultiplier: number = 1.0): void {
    const pos = entity.getComponent<PositionComponent>('Position');
    const mov = entity.getComponent<MovementComponent>('Movement');
    if (!pos || !mov) return;

    // 1. Heading interpolation
    let headingDiff = (mov.targetHeading - mov.heading + 360) % 360;
    if (headingDiff > 180) headingDiff -= 360;
    if (Math.abs(headingDiff) > 0.05) {
      mov.heading = (mov.heading + Math.sign(headingDiff) * Math.min(Math.abs(headingDiff), mov.turnRate) + 360) % 360;
    } else {
      mov.heading = mov.targetHeading;
    }

    // 2. Depth interpolation
    const depthDiff = mov.targetDepth - pos.depth;
    if (Math.abs(depthDiff) > 0.2) {
      pos.depth += Math.sign(depthDiff) * Math.min(Math.abs(depthDiff), mov.diveRate);
    } else {
      pos.depth = mov.targetDepth;
    }

    // 3. Speed interpolation
    if (Math.abs(mov.targetSpeed - mov.speed) > 0.1) {
      mov.speed += (mov.targetSpeed - mov.speed) * mov.speedInertia;
    } else {
      mov.speed = mov.targetSpeed;
    }

    // 4. Update coordinates
    const effectiveScale = this.speedScale * speedScaleMultiplier;
    const radHeading = (mov.heading - 90) * (Math.PI / 180);
    pos.wx += Math.cos(radHeading) * mov.speed * effectiveScale;
    pos.wy += Math.sin(radHeading) * mov.speed * effectiveScale;
  }

  enforceWorldBounds(entity: Entity, margin: number = 100): boolean {
    const pos = entity.getComponent<PositionComponent>('Position');
    const mov = entity.getComponent<MovementComponent>('Movement');
    if (!pos) return false;

    const bound = this.worldSize / 2 - margin;
    let hitBound = false;

    if (Math.abs(pos.wx) > bound) {
      pos.wx = Math.max(-bound, Math.min(bound, pos.wx));
      if (mov) mov.targetSpeed = 0;
      hitBound = true;
    }
    if (Math.abs(pos.wy) > bound) {
      pos.wy = Math.max(-bound, Math.min(bound, pos.wy));
      if (mov) mov.targetSpeed = 0;
      hitBound = true;
    }

    return hitBound;
  }

  checkCollision(entityA: Entity, entityB: Entity): CollisionEvent | null {
    const posA = entityA.getComponent<PositionComponent>('Position');
    const colA = entityA.getComponent<CollisionComponent>('Collision');
    const posB = entityB.getComponent<PositionComponent>('Position');
    const colB = entityB.getComponent<CollisionComponent>('Collision');

    if (!posA || !colA || !posB || !colB) return null;

    const dx = posA.wx - posB.wx;
    const dy = posA.wy - posB.wy;
    const dist = Math.hypot(dx, dy);
    const minDistance = colA.radius + colB.radius;

    if (dist < minDistance && dist > 0.001) {
      const overlap = minDistance - dist;
      return {
        entityA,
        entityB,
        distance: dist,
        overlap,
        normalX: dx / dist,
        normalY: dy / dist,
      };
    }

    return null;
  }
}
