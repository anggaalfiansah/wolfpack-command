// src/game/behaviors/MovementSystem.ts
import type { ISystem, SystemContext, Entity } from '../../engine';
import {
  PhysicsModule,
  PositionComponent,
  MovementComponent,
  CollisionComponent,
} from '../../engine';

export class MovementSystem implements ISystem {
  readonly id = 'MovementSystem';
  readonly requiredComponents = ['Position', 'Movement'];
  private physics: PhysicsModule;

  constructor(physics: PhysicsModule) {
    this.physics = physics;
  }

  update(entities: Entity[], dt: number, _context: SystemContext): void {
    const obstacles: Entity[] = [];
    const mobileShips: Entity[] = [];

    for (const ent of entities) {
      if (ent.isDead) continue;
      if (ent.type === 'ROCK' || ent.type === 'ICEBERG') {
        obstacles.push(ent);
      } else if (
        ent.type === 'MERCHANT' ||
        ent.type === 'DESTROYER' ||
        ent.type === 'ENEMY' ||
        ent.type === 'ALLY'
      ) {
        mobileShips.push(ent);
      }
    }

    // 1. Update standard movement physics
    for (const ent of entities) {
      if (ent.isDead) continue;
      this.physics.updateMovement(ent, dt);

      if (ent.type === 'PLAYER') {
        this.physics.enforceWorldBounds(ent, 100);
      } else if (ent.type === 'MERCHANT' || ent.type === 'DESTROYER' || ent.type === 'ENEMY') {
        this.physics.enforceWorldBounds(ent, 150);
      }
    }

    // 2. Obstacle collision detection & avoidance for all AI ships
    for (const ship of mobileShips) {
      const pos = ship.getComponent<PositionComponent>('Position')!;
      const mov = ship.getComponent<MovementComponent>('Movement')!;
      const col = ship.getComponent<CollisionComponent>('Collision');
      const shipRadius = col?.radius || 20;

      for (const env of obstacles) {
        const envPos = env.getComponent<PositionComponent>('Position')!;
        const envCol = env.getComponent<CollisionComponent>('Collision')!;

        // Depth relevance check
        const isRockCollision = env.type === 'ROCK' && pos.depth >= (envCol.topDepth || 0);
        const isIcebergCollision =
          env.type === 'ICEBERG' && pos.depth <= (envCol.bottomDepth || 100);

        if (!isRockCollision && !isIcebergCollision) continue;

        const dx = pos.wx - envPos.wx;
        const dy = pos.wy - envPos.wy;
        const dist = Math.hypot(dx, dy);
        const collisionRadius = envCol.radius + shipRadius;

        if (dist > 0.001 && dist < collisionRadius) {
          // Hard collision: push ship outside obstacle and steer along tangent
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = collisionRadius - dist + 3;

          pos.wx += nx * overlap;
          pos.wy += ny * overlap;

          // Compute tangential sliding heading around obstacle perimeter
          const hRad = (mov.heading - 90) * (Math.PI / 180);
          const vx = Math.cos(hRad);
          const vy = Math.sin(hRad);

          const dot1 = vx * -ny + vy * nx;
          const dot2 = vx * ny + vy * -nx;
          const tx = dot1 >= dot2 ? -ny : ny;
          const ty = dot1 >= dot2 ? nx : -nx;
          const tangentHeading =
            (Math.atan2(ty, tx) * (180 / Math.PI) + 90 + 360) % 360;

          mov.targetHeading = tangentHeading;
          mov.heading = tangentHeading;
          mov.speed = Math.max(2.0, mov.speed * 0.85);
        } else if (dist > 0.001 && dist < collisionRadius + 50) {
          // Soft look-ahead avoidance: steer smoothly away before hitting
          const nx = dx / dist;
          const ny = dy / dist;
          const hRad = (mov.heading - 90) * (Math.PI / 180);
          const vx = Math.cos(hRad);
          const vy = Math.sin(hRad);

          // If moving toward obstacle (dot < 0), gently bias heading away
          const dot = vx * nx + vy * ny;
          if (dot < -0.1) {
            const dot1 = vx * -ny + vy * nx;
            const dot2 = vx * ny + vy * -nx;
            const tx = dot1 >= dot2 ? -ny : ny;
            const ty = dot1 >= dot2 ? nx : -nx;
            const tangentHeading =
              (Math.atan2(ty, tx) * (180 / Math.PI) + 90 + 360) % 360;

            mov.targetHeading = tangentHeading;
          }
        }
      }
    }
  }
}
