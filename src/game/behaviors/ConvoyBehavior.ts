// src/game/behaviors/ConvoyBehavior.ts
import type { ISystem, SystemContext, Entity } from '../../engine';
import {
  PositionComponent,
  MovementComponent,
  AIStateComponent,
  RenderableComponent,
} from '../../engine';
import type { SubmarineGameState } from '../SubmarineGameState';

export class ConvoyBehavior implements ISystem {
  readonly id = 'ConvoyBehavior';
  readonly requiredComponents = ['Position', 'Movement', 'AIState', 'Renderable'];

  update(entities: Entity[], _dt: number, context: SystemContext): void {
    const gameState = context.state.getSnapshot() as SubmarineGameState;
    const player = gameState.player;

    const livingMerchants = entities.filter((e) => e.type === 'MERCHANT' && !e.isDead);
    if (livingMerchants.length === 0) return;

    const leader = livingMerchants[0];
    const leadPos = leader.getComponent<PositionComponent>('Position')!;
    const leadMov = leader.getComponent<MovementComponent>('Movement')!;
    const leadAi = leader.getComponent<AIStateComponent>('AIState')!;

    // 1. Update Leader Waypoint & Base Convoy Navigation
    const distToWaypoint = Math.hypot(
      (leadAi.targetWx ?? 0) - leadPos.wx,
      (leadAi.targetWy ?? 0) - leadPos.wy
    );
    const nearMapEdge = Math.abs(leadPos.wx) > 2500 || Math.abs(leadPos.wy) > 2500;

    if (!leadAi.targetWx || distToWaypoint < 280 || nearMapEdge) {
      let newWx = (Math.random() - 0.5) * 4400;
      let newWy = (Math.random() - 0.5) * 4400;
      if (nearMapEdge) {
        newWx = (Math.random() - 0.5) * 2000;
        newWy = (Math.random() - 0.5) * 2000;
      }
      leadAi.targetWx = newWx;
      leadAi.targetWy = newWy;
      leadAi.zigzagTimer = 350 + Math.floor(Math.random() * 300);
      leadAi.zigzagOffset = 0;
    }

    leadAi.zigzagTimer--;
    if (leadAi.zigzagTimer <= 0) {
      const isConvoyAlerted = livingMerchants.some(
        (m) => m.getComponent<AIStateComponent>('AIState')?.alerted
      );
      leadAi.zigzagTimer = isConvoyAlerted
        ? 120 + Math.floor(Math.random() * 120)
        : 350 + Math.floor(Math.random() * 300);
      leadAi.zigzagOffset = (Math.random() - 0.5) * (isConvoyAlerted ? 55 : 35);
    }

    const angleToWaypoint =
      Math.atan2((leadAi.targetWy || 0) - leadPos.wy, (leadAi.targetWx || 0) - leadPos.wx) *
        (180 / Math.PI) +
      90;
    const convoyBaseHeading = (angleToWaypoint + (leadAi.zigzagOffset || 0) + 360) % 360;

    // 2. Update each Merchant in the Convoy Column
    for (let i = 0; i < livingMerchants.length; i++) {
      const ent = livingMerchants[i];
      const pos = ent.getComponent<PositionComponent>('Position')!;
      const mov = ent.getComponent<MovementComponent>('Movement')!;
      const ai = ent.getComponent<AIStateComponent>('AIState')!;
      const rend = ent.getComponent<RenderableComponent>('Renderable')!;

      // Alert timeout & speed regulation
      if (ai.alerted) {
        ai.alertTimer = (ai.alertTimer || 500) - 1;
        if (ai.alertTimer <= 0) {
          ai.alerted = false;
        }
      }

      if (i === 0) {
        // Leader navigation
        mov.targetHeading = convoyBaseHeading;
        const baseSpeed = ai.alerted ? 11 : 8;
        mov.targetSpeed = baseSpeed;
      } else {
        // Followers: maintain tactical column line behind the lead ship
        const spacing = 180;
        const columnOffset = i * spacing;
        const leadRad = (leadMov.heading - 90) * (Math.PI / 180);
        const targetX = leadPos.wx - Math.cos(leadRad) * columnOffset;
        const targetY = leadPos.wy - Math.sin(leadRad) * columnOffset;

        const distToSlot = Math.hypot(targetX - pos.wx, targetY - pos.wy);
        if (distToSlot > 45) {
          const steerToSlot =
            (Math.atan2(targetY - pos.wy, targetX - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;
          mov.targetHeading = steerToSlot;
          const catchupSpeed = leadMov.speed + Math.min(3.5, distToSlot / 70);
          mov.targetSpeed = Math.min(14, catchupSpeed);
        } else {
          mov.targetHeading = leadMov.heading;
          mov.targetSpeed = leadMov.speed;
        }
      }

      // Opacity / Sonar Visibility
      if (
        player.depth <= 15 &&
        gameState.sonar.activePingMode > 0 &&
        Math.hypot(player.wx - pos.wx, player.wy - pos.wy) < 1500
      ) {
        rend.opacity = 1.0;
      } else {
        rend.opacity = Math.max(0, rend.opacity - 0.008);
      }
    }
  }
}
