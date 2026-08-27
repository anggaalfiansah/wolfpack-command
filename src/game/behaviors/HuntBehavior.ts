// src/game/behaviors/HuntBehavior.ts
import type { ISystem, SystemContext, Entity } from '../../engine';
import {
  PositionComponent,
  MovementComponent,
  AIStateComponent,
  RenderableComponent,
  WeaponsComponent,
} from '../../engine';
import { createDepthCharge } from '../entities/DepthCharge';
import { createDeckGunShell } from '../entities/DeckGunShell';
import { SubmarineGameConfig } from '../GameConfig';
import type { SubmarineGameState } from '../SubmarineGameState';

export class HuntBehavior implements ISystem {
  readonly id = 'HuntBehavior';
  readonly requiredComponents = ['Position', 'Movement', 'AIState', 'Renderable'];

  update(entities: Entity[], _dt: number, context: SystemContext): void {
    const gameState = context.state.getSnapshot() as SubmarineGameState;
    const player = gameState.player;

    const diffKey = gameState.settings.difficulty as keyof typeof SubmarineGameConfig.DIFFICULTY;
    const diffSetting = SubmarineGameConfig.DIFFICULTY[diffKey] || SubmarineGameConfig.DIFFICULTY.EASY;
    const noiseMult = player.classData.noiseMultiplier || 1.0;
    const baseDetectionRange = 1250 * (diffSetting.detectionRangeMult || 1.0);

    for (const ent of entities) {
      if (ent.type !== 'DESTROYER' || ent.isDead) continue;

      const pos = ent.getComponent<PositionComponent>('Position')!;
      const mov = ent.getComponent<MovementComponent>('Movement')!;
      const ai = ent.getComponent<AIStateComponent>('AIState')!;
      const rend = ent.getComponent<RenderableComponent>('Renderable')!;
      const wep = ent.getComponent<WeaponsComponent>('Weapons');

      const distToPlayer = Math.hypot(pos.wx - player.wx, pos.wy - player.wy);

      // --- Tactical ASDIC & Acoustic Detection Model ---
      let effDetectionRange = baseDetectionRange;

      // 1. Depth & Thermal Layer (Thermocline at >= 50m):
      // Below 50m, ASDIC sonar waves refract and bounce off the thermocline layer
      if (player.depth >= 50) {
        // Deep thermal layer: drastic reduction in ASDIC detection range
        const depthStealthFactor = Math.min(0.32, Math.max(0.18, 0.7 - (player.depth - 50) * 0.008));
        effDetectionRange *= depthStealthFactor;
      } else if (player.depth >= 20) {
        effDetectionRange *= 0.65; // Moderate depth reduction
      }

      // 2. Speed / Cavitation / Silent Running Modifier:
      if (player.speed === 0) {
        effDetectionRange *= 0.45; // All stop: maximum acoustic stealth
      } else if (player.speed <= 3) {
        effDetectionRange *= 0.65 * noiseMult; // Silent running (1-3 kts)
      } else if (player.speed >= 12) {
        effDetectionRange *= 1.45 * noiseMult; // Flank speed: loud propeller cavitation
      } else if (player.speed > 6) {
        effDetectionRange *= 1.15 * noiseMult; // Full speed
      }

      const isDetected = distToPlayer <= effDetectionRange;

      if (isDetected) {
        const wasHunting = ai.state === 'HUNT';
        ai.state = 'HUNT';
        ai.alerted = true;
        ai.searchTimer = 300; // 5s chase memory

        if (rend.customData) {
          if (rend.customData.pingTimer === undefined) rend.customData.pingTimer = 0;
          if (rend.customData.pingTimer <= 0) {
            if (context.playSound) context.playSound('asdicPing');
            else context.events.emit('play:sound', 'asdicPing');
            rend.customData.pingTimer = 85;
            if (!wasHunting) {
              context.state.addLog(`! ASDIC PING CONTACT: ESCORT ${ent.id} ENGAGING! (RANGE: ${Math.floor(distToPlayer)}m)`, true);
            }
          }
          rend.customData.pingTimer--;
        }
        rend.opacity = 1.0;
      } else {
        if (ai.state === 'HUNT') {
          ai.state = 'SEARCH';
          ai.searchTimer = 240; // 4s search before resuming convoy patrol
          context.state.addLog(`> ASDIC LOST: SUBMERGED IN THERMAL LAYER (${Math.floor(player.depth)}m, ${Math.floor(player.speed)}kts). ESCORT SEARCHING...`);
        }
      }

      // State Actions
      if (ai.state === 'HUNT') {
        const angleToPlayer = (Math.atan2(player.wy - pos.wy, player.wx - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;
        mov.targetHeading = angleToPlayer;
        mov.targetSpeed = 15; // Aggressive flank speed pursuit

        if (wep) {
          // 1. Surface combat: Fire 4" Naval Deck Artillery if player is near surface
          if (player.depth <= 18 && distToPlayer <= 500 && wep.deckGunTimer <= 0) {
            // Target lead calculation for fast moving submarine
            const shellSpeedScaled = SubmarineGameConfig.WEAPONS.DECK_GUN.speed * SubmarineGameConfig.MOVE_SPEED_SCALE;
            const shellFlightTime = distToPlayer / Math.max(0.1, shellSpeedScaled);
            const pRad = (player.heading - 90) * (Math.PI / 180);
            const pvx = Math.cos(pRad) * player.speed * SubmarineGameConfig.MOVE_SPEED_SCALE;
            const pvy = Math.sin(pRad) * player.speed * SubmarineGameConfig.MOVE_SPEED_SCALE;
            const leadX = player.wx + pvx * shellFlightTime * 0.75;
            const leadY = player.wy + pvy * shellFlightTime * 0.75;
            const leadAngle = (Math.atan2(leadY - pos.wy, leadX - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;

            const distRatio = Math.min(1.0, distToPlayer / 450);
            const aimSpread = (Math.random() - 0.5) * (diffSetting.enemyAimSpread || 10) * distRatio * 0.25;
            const fireHeading = (leadAngle + aimSpread + 360) % 360;

            const shell = createDeckGunShell(
              `shell_${Date.now()}_${Math.random()}`,
              pos.wx,
              pos.wy,
              fireHeading,
              SubmarineGameConfig.WEAPONS.DECK_GUN.range,
              'ENEMY'
            );
            if (context.spawnEntity) context.spawnEntity(shell);
            else context.events.emit('spawn:entity', shell);

            if (context.playSound) context.playSound('deckGun');
            else context.events.emit('play:sound', 'deckGun');

            gameState.particles.push({
              wx: pos.wx,
              wy: pos.wy,
              life: 15,
              maxLife: 15,
              color: '#FF6600',
              size: 6,
              isPingWave: true,
              maxRadius: 35,
            });
            wep.deckGunTimer = 90 + Math.floor(Math.random() * 50); // Rapid fire every 1.5 - 2.3s
            context.state.addLog(`! DESTROYER ${ent.id} FIRED 4" ARTILLERY SALVO!`, true);
          }

          // 2. Subsurface combat: Lay depth charge pattern when overhead/intercepting
          if (distToPlayer <= 220 && player.depth > 12 && wep.dropTimer <= 0) {
            const pRad = (player.heading - 90) * (Math.PI / 180);
            const pvx = Math.cos(pRad) * player.speed * SubmarineGameConfig.MOVE_SPEED_SCALE;
            const pvy = Math.sin(pRad) * player.speed * SubmarineGameConfig.MOVE_SPEED_SCALE;

            for (let c = 0; c < 4; c++) {
              const leadOffset = c * 15;
              const dcX = pos.wx + pvx * leadOffset + (Math.random() - 0.5) * 35;
              const dcY = pos.wy + pvy * leadOffset + (Math.random() - 0.5) * 35;
              const depthOffset = (c % 2 === 0 ? 12 : -12) + (Math.random() - 0.5) * 15;
              const targetDepth = Math.max(15, player.depth + depthOffset);

              const dc = createDepthCharge(
                `dc_${Date.now()}_${Math.random()}`,
                dcX,
                dcY,
                targetDepth
              );
              if (context.spawnEntity) context.spawnEntity(dc);
              else context.events.emit('spawn:entity', dc);
            }
            wep.dropTimer = 220;
            context.state.addLog(`! DESTROYER ${ent.id} DROPPED DEPTH CHARGE PATTERN!`, true);
          }

          if (wep.dropTimer > 0) wep.dropTimer--;
          if (wep.deckGunTimer > 0) wep.deckGunTimer--;
        }
      } else if (ai.state === 'SEARCH') {
        mov.targetSpeed = 10;
        ai.searchTimer--;
        if (Math.random() < 0.02) {
          mov.targetHeading = (mov.heading + (Math.random() - 0.5) * 60 + 360) % 360;
        }
        if (ai.searchTimer <= 0) {
          ai.state = 'PATROL';
        }
      } else {
        // PATROL (escort convoy screen)
        let centerWx = ai.patrolCenterWx ?? 0;
        let centerWy = ai.patrolCenterWy ?? 0;

        // If living merchants exist, follow their real-time formation centroid
        const livingMerchants = entities.filter(e => e.type === 'MERCHANT' && !e.isDead);
        if (livingMerchants.length > 0) {
          let sumX = 0;
          let sumY = 0;
          for (const m of livingMerchants) {
            const mPos = m.getComponent<PositionComponent>('Position')!;
            sumX += mPos.wx;
            sumY += mPos.wy;
          }
          centerWx = sumX / livingMerchants.length;
          centerWy = sumY / livingMerchants.length;
          ai.patrolCenterWx = centerWx;
          ai.patrolCenterWy = centerWy;
        }

        const distToCenter = Math.hypot(pos.wx - centerWx, pos.wy - centerWy);
        const angleToCenter = (Math.atan2(centerWy - pos.wy, centerWx - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;

        if (Math.abs(pos.wx) > 2500 || Math.abs(pos.wy) > 2500) {
          mov.targetHeading = (Math.atan2(-pos.wy, -pos.wx) * (180 / Math.PI) + 90 + 360) % 360;
          mov.targetSpeed = 10;
        } else if (distToCenter > 650) {
          // Straying outside escort zone: return to convoy perimeter
          mov.targetHeading = angleToCenter;
          mov.targetSpeed = 12;
        } else if (distToCenter < 220) {
          // Too close inside convoy box: steer outward
          mov.targetHeading = (angleToCenter + 180 + (Math.random() - 0.5) * 40 + 360) % 360;
          mov.targetSpeed = 9;
        } else {
          // Ideal zone: orbit perimeter tangential to protect convoy flanks
          mov.targetHeading = (angleToCenter + 90 + (Math.random() - 0.5) * 30 + 360) % 360;
          mov.targetSpeed = 9.5;
        }
      }

      // Sonar visibility decay
      if (player.depth <= 15 && gameState.sonar.activePingMode > 0 && distToPlayer < 1500) {
        rend.opacity = 1.0;
      } else {
        rend.opacity = Math.max(0, rend.opacity - 0.008);
      }
    }
  }
}
