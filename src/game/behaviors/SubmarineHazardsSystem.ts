// src/game/behaviors/SubmarineHazardsSystem.ts
import type { ISystem, SystemContext, Entity } from '../../engine';
import { PositionComponent, CollisionComponent } from '../../engine';
import type { SubmarineGameState } from '../SubmarineGameState';

export class SubmarineHazardsSystem implements ISystem {
  readonly id = 'SubmarineHazardsSystem';
  readonly requiredComponents = ['Position'];

  private creakTimer: number = 0;
  private alarmTimer: number = 0;
  private collisionCooldown: number = 0;
  private batteryLowLogged: boolean = false;
  private batteryEmptyLogged: boolean = false;
  private oxygenLowLogged: boolean = false;

  public resetTimers(): void {
    this.creakTimer = 0;
    this.alarmTimer = 0;
    this.collisionCooldown = 0;
    this.batteryLowLogged = false;
    this.batteryEmptyLogged = false;
    this.oxygenLowLogged = false;
  }

  private lerpAngle(a: number, b: number, t: number): number {
    const diff = ((b - a + 540) % 360) - 180;
    return (a + diff * t + 360) % 360;
  }

  update(entities: Entity[], _dt: number, context: SystemContext): void {
    const gameState = context.state.getState() as SubmarineGameState;
    const player = gameState.player;
    const settings = gameState.settings;
    const classData = player.classData;

    const crushWarning = classData.crushDepthWarning || 90;
    const crushDamage = classData.crushDepthDamage || 120;
    const maxSafeDepth = classData.maxSafeDepth || 150;
    const maxClassHull = classData.hull || 100;
    const baseCrew = classData.crew || 15;
    const crewEff = Math.min(2.5, Math.max(0.33, settings.crew / baseCrew));

    if (this.collisionCooldown > 0) this.collisionCooldown--;

    // 1. Torpedo per-tube reload pipeline
    const maxBowTubes = player.maxTubes || classData.bowTubes || 6;
    const baseReloadTicks = classData.tubeReloadTime || 240;

    if (player.loadedTubes < maxBowTubes && player.torpedoAmmo > player.loadedTubes) {
      if (player.torpedoReloadTimer <= 0) {
        player.torpedoReloadTimer = Math.max(40, Math.round(baseReloadTicks / crewEff));
      } else {
        player.torpedoReloadTimer--;
        if (player.torpedoReloadTimer <= 0) {
          player.loadedTubes = Math.min(maxBowTubes, player.loadedTubes + 1);
          player.tubes = player.loadedTubes;
          context.state.addLog(`> TORPEDO TUBE RELOADED! (${player.loadedTubes}/${maxBowTubes} READY)`, false);
          if (player.loadedTubes < maxBowTubes && player.torpedoAmmo > player.loadedTubes) {
            player.torpedoReloadTimer = Math.max(40, Math.round(baseReloadTicks / crewEff));
          } else {
            player.torpedoReloadTimer = 0;
          }
        }
      }
    } else if (player.torpedoReloadTimer > 0 && player.loadedTubes >= maxBowTubes) {
      player.torpedoReloadTimer = 0;
    }

    // 2. Damage Control Crew Repairs
    if (player.hull <= 0) {
      player.hull = 0;
      return; // SubmarineGame main loop handles GAMEOVER transition with sinking animation
    } else if (player.hull < maxClassHull && player.battery > 100 && player.depth < crushWarning) {
      player.hull = Math.min(maxClassHull, player.hull + 0.003 * crewEff);
    }

    // 3. Auto-Diesel logic
    const snorkelDepth = classData.snorkelCapable ? 12 : 5;
    const wasDieselOn = player.dieselOn;
    if (player.depth <= snorkelDepth) {
      player.dieselOn = true;
    } else {
      player.dieselOn = false;
    }

    if (wasDieselOn && !player.dieselOn) {
      context.state.addLog('DIESEL AUTO-SHUTDOWN! RUNNING ON BATTERY.', true);
      if (player.deckGunMode) {
        player.deckGunMode = false;
        context.state.addLog('DECK GUN SECURED FOR DIVE.', true);
      }
    } else if (!wasDieselOn && player.dieselOn) {
      context.state.addLog('SURFACED. DIESEL ENGINES RUNNING.');
    }

    // 4. Speed limit & battery depletion enforcement
    if (!player.dieselOn && player.battery <= 0) {
      if (player.targetSpeed > 0) {
        player.targetSpeed = 0;
        context.state.addLog('! CRITICAL: BATTERY EXHAUSTED! MOTORS DEAD. COASTING TO A HALT.', true);
        context.events.emit('play:sound', 'alarm');
      }
    } else {
      const maxSpeedAllowed = player.dieselOn
        ? classData.surfaceSpeed + 2
        : classData.submergedSpeed + 1;
      if (player.targetSpeed > maxSpeedAllowed) {
        player.targetSpeed = maxSpeedAllowed;
      }
    }

    // 5. Obstacle collisions (Deflect & Slide physics)
    for (const env of entities) {
      if (env.type === 'ROCK' || env.type === 'ICEBERG') {
        const envPos = env.getComponent<PositionComponent>('Position')!;
        const envCol = env.getComponent<CollisionComponent>('Collision')!;

        const dx = player.wx - envPos.wx;
        const dy = player.wy - envPos.wy;
        const dist = Math.hypot(dx, dy);
        const collisionRadius = envCol.radius + 15;

        if (dist < collisionRadius && dist > 0.01) {
          const isRockCollision = env.type === 'ROCK' && player.depth >= (envCol.topDepth || 0);
          const isIcebergCollision =
            env.type === 'ICEBERG' && player.depth <= (envCol.bottomDepth || 100);

          if (isRockCollision || isIcebergCollision) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = Math.max(3, collisionRadius - dist + 5);

            // Gentle push away from obstacle boundary
            player.wx += nx * overlap;
            player.wy += ny * overlap;

            // Compute player velocity vector
            const playerHeadingRad = (player.heading - 90) * (Math.PI / 180);
            const curSpeed = Math.max(0.1, player.speed);
            const vx = Math.cos(playerHeadingRad) * curSpeed;
            const vy = Math.sin(playerHeadingRad) * curSpeed;

            // Dot product with normal vector (pointing outward from obstacle)
            const dot = vx * nx + vy * ny;

            // Reflect vector: R = V - 2*(V.N)*N
            const rx = vx - 2 * dot * nx;
            const ry = vy - 2 * dot * ny;
            const reflectedDeg = (Math.atan2(ry, rx) * (180 / Math.PI) + 90 + 360) % 360;

            // Tangential sliding direction (along the obstacle perimeter)
            const t1x = -ny, t1y = nx;
            const t2x = ny, t2y = -nx;
            const dot1 = vx * t1x + vy * t1y;
            const dot2 = vx * t2x + vy * t2y;
            const tx = dot1 >= dot2 ? t1x : t2x;
            const ty = dot1 >= dot2 ? t1y : t2y;
            const tangentDeg = (Math.atan2(ty, tx) * (180 / Math.PI) + 90 + 360) % 360;

            // Blend 55% reflection and 45% tangent slide
            const blendedHeading = this.lerpAngle(reflectedDeg, tangentDeg, 0.45);
            player.heading = blendedHeading;
            player.targetHeading = blendedHeading;

            // Impact severity (1.0 = direct head-on collision, ~0.1 = glancing blow)
            const incidence = Math.min(1.0, Math.max(0.15, -dot / curSpeed));

            // Reduce speed without full dead-stop: glancing scrape retains high speed
            player.speed = Math.max(0.5, player.speed * (1 - incidence * 0.65));
            player.targetSpeed = Math.max(0.5, Math.min(player.targetSpeed, player.speed));

            if (this.collisionCooldown <= 0) {
              this.collisionCooldown = 45;
              const objName = isRockCollision ? 'REEF' : 'ICEBERG';
              const dVal = Math.floor(isRockCollision ? envCol.topDepth || 0 : envCol.bottomDepth || 0);

              const speedFactor = Math.max(1, player.speed / 3);
              const impactDmg = Math.max(1, (isRockCollision ? 2 : 3) * speedFactor * incidence);
              player.hull = Math.max(0, player.hull - impactDmg);
              gameState.damageFlash = Math.min(1.0, gameState.damageFlash + 0.35 * incidence);

              context.state.addLog(
                `COLLISION: HULL SCRAPED ${objName} AT ${dVal}M! DEFLECTED (-${impactDmg.toFixed(1)} HP)`,
                true
              );
              context.events.emit('play:sound', 'hullCreak');
            }
          }
        }
      }
    }

    // 6. Crush depth hazard
    if (player.depth > crushWarning) {
      this.creakTimer++;
      if (this.creakTimer > 180) {
        this.creakTimer = 0;
        context.events.emit('play:sound', 'hullCreak');
        context.state.addLog(`WARNING: HIGH PRESSURE DANGER AT ${Math.floor(player.depth)}M!`, true);
      }
    }

    if (player.depth > crushDamage) {
      const damage = (player.depth - crushDamage) * 0.005;
      player.hull -= damage;
      gameState.damageFlash = Math.min(1.0, gameState.damageFlash + 0.1);
      if (Math.random() < 0.05) {
        context.state.addLog(`HULL CRUSHING DAMAGE! DEPTH: ${Math.floor(player.depth)}M`, true);
      }
    }

    if (player.depth >= maxSafeDepth) {
      player.hull = 0; // SubmarineGame main loop handles GAMEOVER transition
      context.state.addLog('CRITICAL: HULL IMPLODED AT EXTREME DEPTH!', true);
    }

    // 7. Battery & Oxygen & Crew Casualty Asphyxiation
    if (player.dieselOn) {
      player.oxygen = Math.min(settings.maxOxygen, player.oxygen + 15);
      player.battery = Math.min(settings.maxBattery, player.battery + 2.5);
      this.batteryLowLogged = false;
      this.batteryEmptyLogged = false;
      this.oxygenLowLogged = false;
    } else {
      const activeCrew = player.crewAlive > 0 ? player.crewAlive : 1;
      const depletionRate = activeCrew * 0.02;
      player.oxygen = Math.max(0, player.oxygen - depletionRate);

      if (player.oxygen <= settings.maxOxygen * 0.25 && player.oxygen > 0 && !this.oxygenLowLogged) {
        this.oxygenLowLogged = true;
        context.state.addLog(`! WARNING: OXYGEN LOW (${Math.floor(player.oxygen)}L / 25%)! SURFACE TO VENTILATE AIR.`, true);
        context.events.emit('play:sound', 'alarm');
      }

      if (player.oxygen <= 0) {
        // Progressive asphyxiation casualties: 1 crew member suffocates every ~150 ticks (~2.5s)
        this.alarmTimer++;

        if (this.alarmTimer % 50 === 0) {
          gameState.damageFlash = Math.min(1.0, gameState.damageFlash + 0.35);
          context.events.emit('play:sound', 'alarm');
        }

        if (this.alarmTimer >= 150 && player.crewAlive > 0) {
          this.alarmTimer = 0;
          player.crewAlive--;
          const maxCrew = player.maxCrew || classData.crew || 15;
          const currentEff = Math.floor((player.crewAlive / maxCrew) * 100);

          if (player.crewAlive > 0) {
            context.state.addLog(
              `! CASUALTY: CREW MEMBER SUFFOCATED! (${player.crewAlive} / ${maxCrew} CREW REMAINING - EFF: ${currentEff}%)`,
              true
            );
          } else {
            context.state.addLog('! ALL HANDS LOST: ENTIRE CREW PERISHED FROM TOTAL OXYGEN DEPLETION!', true);
            // SubmarineGame main loop handles GAMEOVER via crewAlive <= 0 check
          }
        }
      }

      if (player.speed > 0) {
        const drain = 0.05 + player.speed * player.speed * 0.01;
        player.battery = Math.max(0, player.battery - drain);

        if (player.battery <= settings.maxBattery * 0.20 && player.battery > 0 && !this.batteryLowLogged) {
          this.batteryLowLogged = true;
          context.state.addLog(`! CAUTION: BATTERIES AT 20% (${Math.floor(player.battery)} kW)! PREPARE TO SURFACE.`, true);
          context.events.emit('play:sound', 'alarm');
        }

        if (player.battery <= 0) {
          player.battery = 0;
          if (!this.batteryEmptyLogged) {
            this.batteryEmptyLogged = true;
            player.targetSpeed = 0;
            context.state.addLog(`! CRITICAL: BATTERIES EXHAUSTED (0 kW)! MOTORS DEAD - BLOW TANKS TO SURFACE!`, true);
            context.events.emit('play:sound', 'alarm');
          }
        }
      }
    }
  }
}
