// src/game/behaviors/AllyFormationBehavior.ts
import type { ISystem, SystemContext, Entity } from '../../engine';
import {
  PositionComponent,
  MovementComponent,
  WeaponsComponent,
} from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';
import { createTorpedo } from '../entities/Torpedo';
import type { SubmarineGameState } from '../SubmarineGameState';

export class AllyFormationBehavior implements ISystem {
  readonly id = 'AllyFormationBehavior';
  readonly requiredComponents = ['Position', 'Movement', 'AIState'];

  update(entities: Entity[], _dt: number, context: SystemContext): void {
    const gameState = context.state.getSnapshot() as SubmarineGameState;
    const player = gameState.player;
    const order = player.allyOrder || 'SHADOW';

    for (const ent of entities) {
      if (ent.type !== 'ALLY' || ent.isDead) continue;

      const pos = ent.getComponent<PositionComponent>('Position')!;
      const mov = ent.getComponent<MovementComponent>('Movement')!;
      const wep = ent.getComponent<WeaponsComponent>('Weapons');

      if (order === 'ATTACK') {
        // Find closest enemy
        let targetEnemy: Entity | null = null;
        let minEnemyDist = SubmarineGameConfig.SONAR_RADIUS * 2.2;

        for (const other of entities) {
          if (
            !other.isDead &&
            (other.type === 'ENEMY' || other.type === 'MERCHANT' || other.type === 'DESTROYER')
          ) {
            const oPos = other.getComponent<PositionComponent>('Position');
            if (oPos) {
              const d = Math.hypot(oPos.wx - pos.wx, oPos.wy - pos.wy);
              if (d < minEnemyDist) {
                minEnemyDist = d;
                targetEnemy = other;
              }
            }
          }
        }

        if (targetEnemy) {
          const tPos = targetEnemy.getComponent<PositionComponent>('Position')!;
          const angleToTarget =
            (Math.atan2(tPos.wy - pos.wy, tPos.wx - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;

          mov.targetHeading = angleToTarget;
          mov.targetSpeed = 10;
          mov.targetDepth = 15;

          if (wep && wep.reloadTimer <= 0 && minEnemyDist < 700) {
            const torp = createTorpedo(
              `ally_torp_${Date.now()}`,
              'ALLY',
              pos.wx,
              pos.wy,
              angleToTarget,
              tPos.depth,
              SubmarineGameConfig.WEAPONS.TORPEDO.playerSpeed,
              SubmarineGameConfig.WEAPONS.TORPEDO.range,
              true // Guided homing
            );
            if (context.spawnEntity) context.spawnEntity(torp);
            else context.events.emit('spawn:entity', torp);

            if (context.playSound) context.playSound('torpedo');
            else context.events.emit('play:sound', 'torpedo');

            context.state.addLog(
              `U-47 (ATTACK): LAUNCHED TORPEDO AT ${targetEnemy.id || targetEnemy.type}!`
            );
            wep.reloadTimer = 700;
          }
        }
      } else if (order === 'DISENGAGE') {
        const targetX = player.wx + 80;
        const targetY = player.wy + 80;
        const distToPlayer = Math.hypot(targetX - pos.wx, targetY - pos.wy);

        if (distToPlayer > 50) {
          const angleToPlayer =
            (Math.atan2(targetY - pos.wy, targetX - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;
          mov.targetHeading = angleToPlayer;
          mov.targetSpeed = Math.min(18, Math.max(0, player.speed + 4));
        } else {
          mov.targetSpeed = player.speed;
        }
        mov.targetDepth = player.depth;
      } else {
        // SHADOW
        const radHeading = (player.heading - 90) * (Math.PI / 180);
        const flankX = player.wx + Math.cos(radHeading + Math.PI / 2) * 450;
        const flankY = player.wy + Math.sin(radHeading + Math.PI / 2) * 450;
        mov.targetDepth = player.depth;

        const distToFlank = Math.hypot(flankX - pos.wx, flankY - pos.wy);
        if (distToFlank > 80) {
          const angleToFlank =
            (Math.atan2(flankY - pos.wy, flankX - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;
          mov.targetHeading = angleToFlank;
          mov.targetSpeed = Math.min(20, Math.max(0, player.speed + 4));
        } else {
          mov.targetHeading = player.heading;
          mov.targetSpeed = player.speed;
        }
      }

      if (wep && wep.reloadTimer > 0) {
        wep.reloadTimer--;
      }
    }
  }
}
