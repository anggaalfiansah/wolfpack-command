// src/game/behaviors/PatrolBehavior.ts
import type { ISystem, SystemContext, Entity } from '../../engine';
import {
  PositionComponent,
  MovementComponent,
  AIStateComponent,
  SonarComponent,
  RenderableComponent,
  WeaponsComponent,
} from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';
import { createTorpedo } from '../entities/Torpedo';
import { createDeckGunShell } from '../entities/DeckGunShell';
import type { SubmarineGameState } from '../SubmarineGameState';

export class PatrolBehavior implements ISystem {
  readonly id = 'PatrolBehavior';
  readonly requiredComponents = ['Position', 'Movement', 'AIState', 'Sonar'];

  update(entities: Entity[], _dt: number, context: SystemContext): void {
    const gameState = context.state.getSnapshot() as SubmarineGameState;
    const player = gameState.player;
    const diffKey = gameState.settings.difficulty as keyof typeof SubmarineGameConfig.DIFFICULTY;
    const diffSetting = SubmarineGameConfig.DIFFICULTY[diffKey] || SubmarineGameConfig.DIFFICULTY.EASY;
    const noiseMult = player.classData.noiseMultiplier || 1.0;

    for (const ent of entities) {
      if (ent.type !== 'ENEMY' || ent.isDead) continue;

      const pos = ent.getComponent<PositionComponent>('Position')!;
      const mov = ent.getComponent<MovementComponent>('Movement')!;
      const ai = ent.getComponent<AIStateComponent>('AIState')!;
      const sonar = ent.getComponent<SonarComponent>('Sonar')!;
      const rend = ent.getComponent<RenderableComponent>('Renderable')!;
      const wep = ent.getComponent<WeaponsComponent>('Weapons');

      // 1. Oxygen & Battery management for Enemy Sub
      if (pos.depth > 10) {
        if (sonar.dieselOn) sonar.dieselOn = false;
        sonar.oxygen = Math.max(0, sonar.oxygen - 0.2);
        if (mov.speed > 2) sonar.battery = Math.max(0, sonar.battery - 0.05);
      } else {
        if (sonar.dieselOn) {
          sonar.battery = Math.min(sonar.maxBattery, sonar.battery + 2.5);
          sonar.oxygen = Math.min(sonar.maxOxygen, sonar.oxygen + 30);
          rend.opacity = 1.0;
        }
      }

      if ((sonar.battery < 400 || sonar.oxygen < 1500) && !sonar.dieselOn) {
        mov.targetDepth = 5;
        if (pos.depth <= 10) {
          sonar.dieselOn = true;
          context.state.addLog(`ACOUSTIC ALERT: ENEMY ${ent.id} DIESEL ENGINES DETECTED!`, true);
        }
      } else if (sonar.battery >= 2800 && sonar.oxygen >= 9000 && sonar.dieselOn) {
        sonar.dieselOn = false;
        mov.targetDepth = 100 + Math.floor(Math.random() * 100);
      }

      // 2. Navigation / Patrol boundary
      if (Math.abs(pos.wx) > 2500 || Math.abs(pos.wy) > 2500) {
        mov.targetHeading = (Math.atan2(-pos.wy, -pos.wx) * (180 / Math.PI) + 90 + 360) % 360;
      } else if (!ai.alerted) {
        ai.patrolTimer = (ai.patrolTimer || 0) - 1;
        if (ai.patrolTimer <= 0) {
          ai.patrolTimer = 150 + Math.floor(Math.random() * 200);
          mov.targetHeading = (mov.heading + (Math.random() - 0.5) * 80 + 360) % 360;
          mov.targetSpeed = 4.0 + Math.random() * 3.5;
        }
      }

      // 3. Proximity / Noise detection
      const distToPlayer = Math.hypot(pos.wx - player.wx, pos.wy - player.wy);
      let baseNoiseRange = 450;
      if (player.speed === 0) baseNoiseRange = 180;
      else if (player.speed <= 3) baseNoiseRange = 300;
      else if (player.speed > 8) baseNoiseRange = 1100;
      else if (player.speed > 5) baseNoiseRange = 750;

      const playerNoiseRange = baseNoiseRange * noiseMult * (diffSetting.detectionRangeMult || 1.0);
      const isSurfaceDetected = player.depth <= 15 && distToPlayer <= 800;

      if (distToPlayer <= playerNoiseRange || isSurfaceDetected) {
        if (!ai.alerted) {
          ai.alerted = true;
          ai.lockTimer = 120; // 2 seconds responsive initial lock-on
          context.state.addLog(`! ENEMY ${ent.id} CONTACT ACQUIRED! PREPARING TORPEDO TUBES!`, true);
        }
        ai.alertTimer = 400;
      } else if (ai.alerted) {
        // Player outside noise range: decrement alert timer to allow stealth disengage
        ai.alertTimer = Math.max(0, (ai.alertTimer || 400) - 1);
        if (ai.alertTimer <= 0) {
          ai.alerted = false;
          ai.targetLocked = false;
          ai.evadeHeading = null;
          ai.evadeTimer = 0;
          ai.lockTimer = 0;
          mov.targetSpeed = 4.0 + Math.random() * 3.5;
          context.state.addLog(`> CONTACT CLEARED: ENEMY ${ent.id} LOST HYDROPHONE TRACK.`);
        }
      }

      // Sonar active ping reveal
      if (player.depth <= 15 && gameState.sonar.activePingMode > 0 && distToPlayer <= 1500) {
        rend.opacity = 1.0;
        if (!ai.alerted && player.depth <= 10 && distToPlayer < 800) {
          ai.alerted = true;
          ai.alertTimer = 600;
        }
      }

      if (rend.opacity > 0) {
        if (sonar.dieselOn) rend.opacity = 1.0;
        else rend.opacity = Math.max(0, rend.opacity - 0.008);
      }

      // 4. Combat / Evade / Fire when Alerted
      if (ai.alerted) {
        const exactAngleToPlayer = (Math.atan2(player.wy - pos.wy, player.wx - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;

        // Match dive depth to target depth for direct torpedo intercept
        mov.targetDepth = Math.max(10, player.depth);

        if (ai.evadeHeading !== null && ai.evadeHeading !== undefined) {
          mov.targetHeading = ai.evadeHeading;
          mov.targetSpeed = 8.0;
          ai.evadeTimer = (ai.evadeTimer || 180) - 1;
          if (ai.evadeTimer <= 0) {
            ai.evadeHeading = null;
          }
        } else {
          mov.targetHeading = exactAngleToPlayer;
          mov.targetSpeed = 6.5;
        }

        if (ai.lockTimer > 0) {
          ai.lockTimer--;
          if (ai.lockTimer <= 0) {
            ai.targetLocked = true;
          }
        }

        if (wep) {
          if (wep.reloadTimer > 0) wep.reloadTimer--;
          if (wep.deckGunTimer > 0) wep.deckGunTimer--;

          // Surface engagement with Deck Gun (within 450m)
          if (pos.depth <= 18 && player.depth <= 18 && distToPlayer <= 450 && wep.deckGunTimer <= 0) {
            const spread = (Math.random() - 0.5) * 6;
            const shell = createDeckGunShell(
              `shell_${Date.now()}_${Math.random()}`,
              pos.wx,
              pos.wy,
              (exactAngleToPlayer + spread + 360) % 360,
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
              life: 12,
              maxLife: 12,
              color: '#FF6600',
              size: 6,
              isPingWave: true,
              maxRadius: 30,
            });
            wep.deckGunTimer = 180;
            context.state.addLog(`! ENEMY ${ent.id} FIRED DECK ARTILLERY!`, true);
          }

          // Submerged / Torpedo Salvo Attack (effective combat range <= 1300m)
          if (ai.targetLocked && wep.reloadTimer <= 0 && distToPlayer <= 1300) {
            // Target lead intercept calculation
            const torpSpeedScaled = SubmarineGameConfig.WEAPONS.TORPEDO.enemySpeed * SubmarineGameConfig.MOVE_SPEED_SCALE;
            const timeToTarget = distToPlayer / Math.max(0.1, torpSpeedScaled);
            const pRad = (player.heading - 90) * (Math.PI / 180);
            const pvx = Math.cos(pRad) * player.speed * SubmarineGameConfig.MOVE_SPEED_SCALE;
            const pvy = Math.sin(pRad) * player.speed * SubmarineGameConfig.MOVE_SPEED_SCALE;

            const leadWx = player.wx + pvx * timeToTarget * 0.75;
            const leadWy = player.wy + pvy * timeToTarget * 0.75;
            const leadAngle = (Math.atan2(leadWy - pos.wy, leadWx - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;

            const spread = (Math.random() - 0.5) * (diffSetting.enemyAimSpread * 0.4);
            const torpedoHeading = (leadAngle + spread + 360) % 360;
            const torpedoDepth = Math.max(5, player.depth + (Math.random() - 0.5) * 8);

            const torp = createTorpedo(
              `torp_${Date.now()}_${Math.random()}`,
              'ENEMY',
              pos.wx,
              pos.wy,
              torpedoHeading,
              torpedoDepth,
              SubmarineGameConfig.WEAPONS.TORPEDO.enemySpeed,
              1800,
              true // Acoustic terminal homing
            );

            if (context.spawnEntity) context.spawnEntity(torp);
            else context.events.emit('spawn:entity', torp);

            rend.opacity = 1.0;
            if (context.playSound) context.playSound('alarm');
            else context.events.emit('play:sound', 'alarm');

            gameState.particles.push({
              wx: pos.wx,
              wy: pos.wy,
              life: 25,
              maxLife: 25,
              color: 'rgba(255, 60, 60, 0.8)',
              size: 5,
              isPingWave: true,
              maxRadius: 40,
            });
            context.state.addLog(`! TORPEDO LAUNCH: ENEMY ${ent.id} FIRED ACOUSTIC TORPEDO!`, true);

            // Evasion maneuver after launch: turn ~90 degrees away from target vector
            const evadeDir = Math.random() > 0.5 ? 90 : -90;
            ai.evadeHeading = (exactAngleToPlayer + evadeDir + 360) % 360;
            ai.evadeTimer = 150;

            wep.reloadTimer = diffSetting.enemyReload;
            ai.targetLocked = false;
            ai.lockTimer = 180;
          }
        }
      }
    }
  }
}
