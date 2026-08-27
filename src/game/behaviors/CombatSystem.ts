// src/game/behaviors/CombatSystem.ts
import type { ISystem, SystemContext, Entity } from '../../engine';
import {
  PositionComponent,
  MovementComponent,
  HealthComponent,
  RenderableComponent,
  CollisionComponent,
  AIStateComponent,
} from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';

import type { SubmarineGameState, Particle } from '../SubmarineGameState';

export class CombatSystem implements ISystem {
  readonly id = 'CombatSystem';
  readonly requiredComponents = ['Position'];

  private spawnExplosion(particles: Particle[], wx: number, wy: number, count: number = 20): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 4;
      particles.push({
        wx,
        wy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 30 + Math.random() * 20,
        maxLife: 50,
        color: Math.random() < 0.5 ? '#FF4444' : '#FFD700',
        size: 2 + Math.random() * 4,
      });
    }
  }

  update(entities: Entity[], _dt: number, context: SystemContext): void {
    const gameState = context.state.getState() as SubmarineGameState;
    const player = gameState.player;

    // 1. Deck Gun reload timer countdown
    if (player.deckGunTimer > 0) {
      player.deckGunTimer--;
    }

    // 2. Projectiles processing
    for (const ent of entities) {
      if (ent.isDead) continue;

      if (ent.type === 'TORPEDO') {
        this.updateTorpedo(ent, entities, gameState, context);
      } else if (ent.type === 'DECK_GUN_SHELL') {
        this.updateDeckGunShell(ent, entities, gameState, context);
      } else if (ent.type === 'DEPTH_CHARGE') {
        this.updateDepthCharge(ent, gameState, context);
      }
    }

    // 3. Update particle lifetimes
    gameState.particles = gameState.particles.filter((p) => {
      if (p.vx) p.wx += p.vx;
      if (p.vy) p.wy += p.vy;
      p.life--;
      return p.life > 0;
    });

    // 4. Update Damage Flash decay
    if (gameState.damageFlash > 0) {
      gameState.damageFlash = Math.max(0, gameState.damageFlash - 0.05);
    }
  }

  private updateTorpedo(
    torp: Entity,
    allEntities: Entity[],
    gameState: SubmarineGameState,
    context: SystemContext
  ): void {
    const pos = torp.getComponent<PositionComponent>('Position')!;
    const rend = torp.getComponent<RenderableComponent>('Renderable')!;
    const mov = torp.getComponent<MovementComponent>('Movement')!;
    const player = gameState.player;
    const stats = gameState.stats;

    const diffKey = gameState.settings.difficulty as keyof typeof SubmarineGameConfig.DIFFICULTY;
    const diffSetting = SubmarineGameConfig.DIFFICULTY[diffKey] || SubmarineGameConfig.DIFFICULTY.EASY;
    const damageTakenMult = diffSetting.damageTakenMult || 1.0;

    if (rend.customData) {
      rend.customData.distanceToLive -= mov.speed * SubmarineGameConfig.MOVE_SPEED_SCALE;
      if (rend.customData.distanceToLive <= 0) {
        torp.isDead = true;
        return;
      }
    }

    // Obstacle collision check for torpedo
    for (const env of allEntities) {
      if (!env.isDead && (env.type === 'ROCK' || env.type === 'ICEBERG')) {
        const envPos = env.getComponent<PositionComponent>('Position');
        const envCol = env.getComponent<CollisionComponent>('Collision');
        if (envPos && envCol) {
          const d = Math.hypot(envPos.wx - pos.wx, envPos.wy - pos.wy);
          const depthHit =
            (env.type === 'ROCK' && pos.depth >= (envCol.topDepth || 0)) ||
            (env.type === 'ICEBERG' && pos.depth <= (envCol.bottomDepth || 100));
          if (d < envCol.radius && depthHit) {
            torp.isDead = true;
            this.spawnExplosion(gameState.particles, pos.wx, pos.wy, 18);
            context.events.emit('play:sound', 'explosion');
            return;
          }
        }
      }
    }

    // Guided homing mechanics
    if (rend.customData?.guided) {
      if (torp.owner === 'ENEMY') {
        // Enemy acoustic torpedo tracks player or ally within acoustic cone
        const distToPlayer = Math.hypot(player.wx - pos.wx, player.wy - pos.wy);
        const depthDiff = Math.abs(player.depth - pos.depth);
        if (distToPlayer < 480 && depthDiff < 45 && player.speed > 2) {
          const targetAngle = (Math.atan2(player.wy - pos.wy, player.wx - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;
          let angleDiff = (targetAngle - mov.heading + 360) % 360;
          if (angleDiff > 180) angleDiff -= 360;
          mov.heading = (mov.heading + Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), 0.9) + 360) % 360;
          mov.targetHeading = mov.heading;
        }
      } else if (torp.owner === 'PLAYER' || torp.owner === 'ALLY') {
        let nearestTarget: Entity | null = null;
        let nearestDist = 450;

        for (const t of allEntities) {
          if (!t.isDead && (t.type === 'ENEMY' || t.type === 'MERCHANT' || t.type === 'DESTROYER')) {
            const tPos = t.getComponent<PositionComponent>('Position')!;
            const d = Math.hypot(tPos.wx - pos.wx, tPos.wy - pos.wy);
            if (d < nearestDist && Math.abs(tPos.depth - pos.depth) < 45) {
              nearestDist = d;
              nearestTarget = t;
            }
          }
        }

        if (nearestTarget) {
          const tPos = nearestTarget.getComponent<PositionComponent>('Position')!;
          const targetAngle =
            (Math.atan2(tPos.wy - pos.wy, tPos.wx - pos.wx) * (180 / Math.PI) + 90 + 360) % 360;
          let angleDiff = (targetAngle - mov.heading + 360) % 360;
          if (angleDiff > 180) angleDiff -= 360;
          mov.heading =
            (mov.heading + Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), 1.2) + 360) % 360;
          mov.targetHeading = mov.heading;
        }
      }
    }

    // Wake particle
    if (Math.random() < 0.4) {
      const pColor: string =
        torp.owner === 'ENEMY'
          ? SubmarineGameConfig.COLOR_WARNING
          : torp.owner === 'ALLY'
          ? SubmarineGameConfig.COLOR_ALLY
          : SubmarineGameConfig.COLOR_NEON;

      gameState.particles.push({
        wx: pos.wx,
        wy: pos.wy,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        life: 15,
        maxLife: 15,
        color: pColor,
        size: 1.5,
      });
    }

    // Hit test with 35m depth tolerance for realistic vertical evasion
    let hitTarget: Entity | null = null;
    let isPlayerHit = false;

    if (torp.owner === 'PLAYER' || torp.owner === 'ALLY') {
      for (const t of allEntities) {
        if (!t.isDead && (t.type === 'ENEMY' || t.type === 'MERCHANT' || t.type === 'DESTROYER')) {
          const tPos = t.getComponent<PositionComponent>('Position')!;
          if (
            Math.hypot(tPos.wx - pos.wx, tPos.wy - pos.wy) < 32 &&
            Math.abs(tPos.depth - pos.depth) < 35
          ) {
            hitTarget = t;
            break;
          }
        }
      }
    } else if (torp.owner === 'ENEMY') {
      if (
        Math.hypot(player.wx - pos.wx, player.wy - pos.wy) < 28 &&
        Math.abs(player.depth - pos.depth) < 35
      ) {
        isPlayerHit = true;
      } else {
        for (const t of allEntities) {
          if (!t.isDead && t.type === 'ALLY') {
            const tPos = t.getComponent<PositionComponent>('Position')!;
            if (
              Math.hypot(tPos.wx - pos.wx, tPos.wy - pos.wy) < 28 &&
              Math.abs(tPos.depth - pos.depth) < 35
            ) {
              hitTarget = t;
              break;
            }
          }
        }
      }
    }

    if (hitTarget || isPlayerHit) {
      torp.isDead = true;
      const isPlayerTorp = torp.owner === 'PLAYER';
      const dudRate = isPlayerTorp ? player.classData.dudRate || 0.1 : 0.05;

      if (Math.random() < dudRate) {
        context.events.emit('play:sound', 'dudClang');
        if (isPlayerTorp) {
          stats.dudCount++;
          context.state.addLog(`! DUD: TORPEDO MALFUNCTION ON ${hitTarget?.id || 'TARGET'}!`, true);
        } else {
          context.state.addLog('! LUCKY: ENEMY TORPEDO DUD IMPACT!', false);
        }
      } else {
        const baseDmg = 85 + Math.random() * 35; // Powerful torpedo explosion

        if (isPlayerHit) {
          const dmg = baseDmg * damageTakenMult;
          player.hull = Math.max(0, player.hull - dmg);
          this.spawnExplosion(gameState.particles, player.wx, player.wy, 25);
          gameState.damageFlash = Math.min(1.0, gameState.damageFlash + 0.7);
          context.events.emit('play:sound', 'explosion');
          context.state.addLog(`! CRITICAL: HULL HIT BY TORPEDO (-${Math.floor(dmg)}%)!`, true);
        } else if (hitTarget) {
          const tHealth = hitTarget.getComponent<HealthComponent>('Health')!;
          const tPos = hitTarget.getComponent<PositionComponent>('Position')!;
          const tRend = hitTarget.getComponent<RenderableComponent>('Renderable');

          tHealth.damage(baseDmg);
          this.spawnExplosion(gameState.particles, tPos.wx, tPos.wy, 35);
          context.events.emit('play:sound', 'explosion');

          if (isPlayerTorp) {
            stats.torpedoHits++;
            context.state.addLog(`> TORPEDO HIT ON ${hitTarget.id || hitTarget.type}! (-${Math.floor(baseDmg)} HP)`, true);
          } else if (torp.owner === 'ALLY') {
            context.state.addLog(`> U-47 TORPEDO HIT ON ${hitTarget.id || hitTarget.type}! (-${Math.floor(baseDmg)} HP)`, true);
          } else if (torp.owner === 'ENEMY') {
            context.state.addLog(`! ENEMY TORPEDO HIT ON ${hitTarget.id || hitTarget.type}! (-${Math.floor(baseDmg)} HP)`, true);
          }

          if (tHealth.isDead) {
            hitTarget.isDead = true; // MARK ENTITY AS DEAD SO ECS AND SCENARIOS PURGE IT
            if (hitTarget.type === 'ENEMY') stats.enemiesDestroyed++;
            if (hitTarget.type === 'MERCHANT') {
              stats.merchantsSunk++;
              stats.tonnageSunk += tRend?.customData?.tonnage || 2000;
            }
            if (hitTarget.type === 'DESTROYER') stats.destroyersSunk++;
            context.state.addLog(`> ${hitTarget.id || hitTarget.type} DESTROYED! SINKING RAPIDLY!`);
          } else if (hitTarget.type === 'MERCHANT') {
            // Surviving merchant reacts by accelerating and evasive zigzagging
            const tAi = hitTarget.getComponent<AIStateComponent>('AIState');
            const tMov = hitTarget.getComponent<MovementComponent>('Movement');
            if (tAi && tMov) {
              tAi.alerted = true;
              tAi.zigzagTimer = 40;
              tAi.zigzagOffset = (Math.random() - 0.5) * 60;
              tMov.targetSpeed = Math.min(14, tMov.speed + 3);
            }
          }
        }
      }
    }
  }

  private spawnWaterSplash(particles: Particle[], wx: number, wy: number, count: number = 10): void {
    particles.push({
      wx,
      wy,
      life: 20,
      maxLife: 20,
      color: 'rgba(174, 238, 238, 0.7)',
      size: 4,
      isPingWave: true,
      maxRadius: 28,
    });
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 2;
      particles.push({
        wx,
        wy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 15 + Math.random() * 15,
        maxLife: 30,
        color: Math.random() < 0.5 ? '#AEEEEE' : '#FFFFFF',
        size: 1.5 + Math.random() * 2,
      });
    }
  }

  private updateDeckGunShell(
    shell: Entity,
    allEntities: Entity[],
    gameState: SubmarineGameState,
    context: SystemContext
  ): void {
    const pos = shell.getComponent<PositionComponent>('Position')!;
    const rend = shell.getComponent<RenderableComponent>('Renderable')!;
    const mov = shell.getComponent<MovementComponent>('Movement')!;
    const player = gameState.player;
    const stats = gameState.stats;

    if (rend.customData) {
      rend.customData.distanceToLive -= mov.speed * SubmarineGameConfig.MOVE_SPEED_SCALE;
      if (rend.customData.distanceToLive <= 0) {
        shell.isDead = true;
        // Visible water geyser splash on impact with ocean surface
        this.spawnWaterSplash(gameState.particles, pos.wx, pos.wy, 10);
        return;
      }
    }

    // Obstacle collision check for deck gun shell
    for (const env of allEntities) {
      if (!env.isDead && (env.type === 'ROCK' || env.type === 'ICEBERG')) {
        const envPos = env.getComponent<PositionComponent>('Position');
        const envCol = env.getComponent<CollisionComponent>('Collision');
        if (envPos && envCol) {
          const d = Math.hypot(envPos.wx - pos.wx, envPos.wy - pos.wy);
          const depthHit =
            (env.type === 'ROCK' && (envCol.topDepth || 0) <= 5) ||
            (env.type === 'ICEBERG' && (envCol.bottomDepth || 100) >= 0);
          if (d < envCol.radius && depthHit) {
            shell.isDead = true;
            this.spawnExplosion(gameState.particles, pos.wx, pos.wy, 10);
            context.events.emit('play:sound', 'explosion');
            return;
          }
        }
      }
    }

    const diffKey = gameState.settings.difficulty as keyof typeof SubmarineGameConfig.DIFFICULTY;
    const diffSetting = SubmarineGameConfig.DIFFICULTY[diffKey] || SubmarineGameConfig.DIFFICULTY.EASY;
    const damageTakenMult = diffSetting.damageTakenMult || 1.0;

    let hitTarget: Entity | null = null;
    let isPlayerHit = false;

    if (shell.owner === 'ENEMY') {
      if (Math.hypot(player.wx - pos.wx, player.wy - pos.wy) < 28 && player.depth <= 18) {
        isPlayerHit = true;
      } else {
        for (const t of allEntities) {
          if (!t.isDead && t.type === 'ALLY') {
            const tPos = t.getComponent<PositionComponent>('Position')!;
            if (Math.hypot(tPos.wx - pos.wx, tPos.wy - pos.wy) < 28 && tPos.depth <= 18) {
              hitTarget = t;
              break;
            }
          }
        }
      }
    } else {
      for (const t of allEntities) {
        if (!t.isDead && (t.type === 'MERCHANT' || t.type === 'DESTROYER' || t.type === 'ENEMY')) {
          const tPos = t.getComponent<PositionComponent>('Position')!;
          if (Math.hypot(tPos.wx - pos.wx, tPos.wy - pos.wy) < 30 && tPos.depth <= 18) {
            hitTarget = t;
            break;
          }
        }
      }
    }

    if (isPlayerHit) {
      shell.isDead = true;
      const dmg = (20 + Math.random() * 15) * damageTakenMult;
      player.hull = Math.max(0, player.hull - dmg);
      this.spawnExplosion(gameState.particles, player.wx, player.wy, 16);
      gameState.damageFlash = Math.min(1.0, gameState.damageFlash + 0.6);
      context.events.emit('play:sound', 'explosion');
      context.state.addLog(`! WARNING: HULL HIT BY ENEMY DECK GUN (-${Math.floor(dmg)}%)!`, true);
    } else if (hitTarget) {
      shell.isDead = true;
      const tHealth = hitTarget.getComponent<HealthComponent>('Health')!;
      const tPos = hitTarget.getComponent<PositionComponent>('Position')!;
      const tRend = hitTarget.getComponent<RenderableComponent>('Renderable');

      const dmg = 35 + Math.random() * 20;
      tHealth.damage(dmg);
      this.spawnExplosion(gameState.particles, tPos.wx, tPos.wy, 16);
      context.events.emit('play:sound', 'explosion');

      if (shell.owner === 'PLAYER') {
        context.state.addLog(`> DECK GUN HIT ON ${hitTarget.id || hitTarget.type}! (-${Math.floor(dmg)} HP)`);
      }

      if (tHealth.isDead) {
        hitTarget.isDead = true;
        if (hitTarget.type === 'ENEMY') stats.enemiesDestroyed++;
        if (hitTarget.type === 'MERCHANT') {
          stats.merchantsSunk++;
          stats.tonnageSunk += tRend?.customData?.tonnage || 2000;
        }
        if (hitTarget.type === 'DESTROYER') stats.destroyersSunk++;
        context.state.addLog(`> TARGET DESTROYED: ${hitTarget.id || hitTarget.type} SUNK BY DECK ARTILLERY!`);
      }
    }
  }

  private updateDepthCharge(
    dc: Entity,
    gameState: SubmarineGameState,
    context: SystemContext
  ): void {
    const pos = dc.getComponent<PositionComponent>('Position')!;
    const rend = dc.getComponent<RenderableComponent>('Renderable')!;
    const player = gameState.player;

    const diffKey = gameState.settings.difficulty as keyof typeof SubmarineGameConfig.DIFFICULTY;
    const diffSetting = SubmarineGameConfig.DIFFICULTY[diffKey] || SubmarineGameConfig.DIFFICULTY.EASY;
    const damageTakenMult = diffSetting.damageTakenMult || 1.0;

    pos.depth += 0.8;
    if (rend.customData) {
      rend.customData.pingTimer--;

      if (rend.customData.pingTimer <= 0 || pos.depth >= rend.customData.targetDepth) {
        dc.isDead = true;
        this.spawnExplosion(gameState.particles, pos.wx, pos.wy, 24);
        // Expanding underwater shockwave ring
        gameState.particles.push({
          wx: pos.wx,
          wy: pos.wy,
          life: 30,
          maxLife: 30,
          color: 'rgba(255, 60, 60, 0.8)',
          size: 5,
          isPingWave: true,
          maxRadius: 90,
        });
        context.events.emit('play:sound', 'depthCharge');

        const distToPlayer = Math.hypot(pos.wx - player.wx, pos.wy - player.wy);
        const depthDiff = Math.abs(pos.depth - player.depth);

        if (distToPlayer < 110 && depthDiff < 65) {
          const dmg = (22 + Math.random() * 16) * damageTakenMult;
          player.hull = Math.max(0, player.hull - dmg);
          gameState.damageFlash = Math.min(1.0, gameState.damageFlash + 0.8);
          context.state.addLog(`! CRITICAL: DEPTH CHARGE BLAST (-${Math.floor(dmg)}%)! HULL BREACH RISK!`, true);
        } else if (distToPlayer < 240 && depthDiff < 90) {
          gameState.damageFlash = Math.min(0.4, gameState.damageFlash + 0.25);
          context.state.addLog(`! NEAR MISS: DEPTH CHARGE DETONATED AT ${Math.floor(distToPlayer)}m! HULL SHAKEN!`, true);
        }
      }
    }
  }
}
