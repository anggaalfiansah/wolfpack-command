// src/game/SubmarineGame.ts
import {
  GameLoop,
  StateManager,
  EventBus,
  EntitySystem,
  PhysicsModule,
  Camera,
  RenderPipeline,
  AudioManager,
  InputManager,
  PositionComponent,
  type Entity,
} from '../engine';
import { SubmarineGameConfig } from './GameConfig';
import {
  createInitialSubmarineState,
  type SubmarineGameState,
  type GamePhase,
} from './SubmarineGameState';
import { SubmarineSounds } from './sounds/SubmarineSounds';
import { SubmarineInputBindings } from './input/SubmarineInputBindings';
import { createTorpedo } from './entities/Torpedo';
import { createDeckGunShell } from './entities/DeckGunShell';
import { MovementSystem } from './behaviors/MovementSystem';
import { PatrolBehavior } from './behaviors/PatrolBehavior';
import { HuntBehavior } from './behaviors/HuntBehavior';
import { ConvoyBehavior } from './behaviors/ConvoyBehavior';
import { AllyFormationBehavior } from './behaviors/AllyFormationBehavior';
import { CombatSystem } from './behaviors/CombatSystem';
import { SubmarineHazardsSystem } from './behaviors/SubmarineHazardsSystem';

import { SonarViewRenderer } from './renderers/SonarViewRenderer';
import { CompassRoseRenderer } from './renderers/CompassRoseRenderer';
import { ParticleRenderer } from './renderers/ParticleRenderer';
import { PeriscopeOverlay } from './renderers/PeriscopeOverlay';
import { DepthGaugeRenderer } from './renderers/DepthGaugeRenderer';
import { DamageFlashRenderer } from './renderers/DamageFlashRenderer';
import { MinimapRenderer } from './renderers/MinimapRenderer';

import { getScenarioById } from './scenarios';

export class SubmarineGame {
  public readonly state: StateManager<SubmarineGameState>;
  public readonly events: EventBus;
  public readonly ecs: EntitySystem;
  public readonly physics: PhysicsModule;
  public readonly camera: Camera;
  public readonly sonarPipeline: RenderPipeline;
  public readonly minimapPipeline: RenderPipeline;
  public readonly audio: AudioManager;
  public readonly input: InputManager;
  public readonly loop: GameLoop;

  private hazardsSystem: SubmarineHazardsSystem;
  private pendingEndgame: { phase: GamePhase; timer: number; message?: string } | null = null;
  private spawnHandler = (ent: Entity) => this.ecs.addEntity(ent);
  private soundHandler = (soundId: string) => this.audio.play(soundId);

  constructor(initialClassId: string = "GATO") {
    // 1. Core modules
    this.state = new StateManager<SubmarineGameState>(createInitialSubmarineState(initialClassId));
    this.events = new EventBus();
    this.ecs = new EntitySystem();
    this.physics = new PhysicsModule(SubmarineGameConfig.WORLD_SIZE, SubmarineGameConfig.MOVE_SPEED_SCALE);
    this.camera = new Camera(600, 600);
    this.audio = new AudioManager();
    this.input = new InputManager();
    this.loop = new GameLoop();

    // 2. Audio registry
    this.audio.registerBatch(SubmarineSounds);

    // 3. Input bindings
    for (const b of SubmarineInputBindings) {
      this.input.bind(b.action, b.keys);
    }
    this.bindInputEvents();

    // 4. Register ECS systems
    this.hazardsSystem = new SubmarineHazardsSystem();
    this.ecs.registerSystem(new MovementSystem(this.physics));
    this.ecs.registerSystem(new PatrolBehavior());
    this.ecs.registerSystem(new HuntBehavior());
    this.ecs.registerSystem(new ConvoyBehavior());
    this.ecs.registerSystem(new AllyFormationBehavior());
    this.ecs.registerSystem(new CombatSystem());
    this.ecs.registerSystem(this.hazardsSystem);

    // 5. Register Render layers
    this.sonarPipeline = new RenderPipeline();
    this.sonarPipeline.addLayer(new SonarViewRenderer());
    this.sonarPipeline.addLayer(new CompassRoseRenderer());
    this.sonarPipeline.addLayer(new ParticleRenderer());
    this.sonarPipeline.addLayer(new PeriscopeOverlay());
    this.sonarPipeline.addLayer(new DepthGaugeRenderer());
    this.sonarPipeline.addLayer(new DamageFlashRenderer());

    this.minimapPipeline = new RenderPipeline();
    this.minimapPipeline.addLayer(new MinimapRenderer());

    // 6. Connect Event Listeners
    this.registerCoreEventListeners();

    // 7. Setup Game Loop
    let lastUiUpdate = 0;
    this.loop.onUpdate((dt, totalTime) => {
      if (this.state.getSnapshot().phase !== 'PLAYING') return;

      // Process input continuous actions (only if not sinking)
      if (!this.pendingEndgame) {
        this.input.updateContinuous();
      }

      // Update state physics
      this.updatePlayerMovement();

      // Update ECS systems
      this.ecs.update(dt, {
        state: this.state,
        events: this.events,
        spawnEntity: (ent: Entity) => this.ecs.addEntity(ent),
        playSound: (soundId: string) => this.audio.play(soundId),
        dt,
      });

      // Update Sonar rotation
      const s = this.state.getState();
      s.sonar.angle -= 0.02;
      if (s.sonar.activePingMode > 0) {
        s.sonar.activePingMode--;
      }

      // 1. Check immediate player destruction (Hull breach or crew loss)
      if ((s.player.hull <= 0 || s.player.crewAlive <= 0) && !this.pendingEndgame) {
        s.player.hull = 0;
        s.player.speed = 0;
        s.player.targetSpeed = 0;
        s.player.targetDepth = 300;
        this.audio.play('explosion');
        this.state.addLog('! CRITICAL: HULL BREACHED - ALL COMPARTMENTS FLOODED! SUB SINKING!', true);

        // Spawn dramatic explosion debris particles
        for (let i = 0; i < 35; i++) {
          const angle = Math.random() * Math.PI * 2;
          const spd = 0.5 + Math.random() * 3.5;
          s.particles.push({
            wx: s.player.wx,
            wy: s.player.wy,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd,
            life: 40 + Math.random() * 30,
            maxLife: 70,
            color: Math.random() < 0.6 ? '#FF3300' : '#FFAA00',
            size: 3 + Math.random() * 4,
          });
        }
        s.damageFlash = 1.0;
        this.pendingEndgame = { phase: 'GAMEOVER', timer: 3.0 };
      }

      // 2. Check scenario completion if not already in endgame transition
      if (!this.pendingEndgame) {
        const activeScenario = getScenarioById(s.activeScenarioId || 'wolfpack_assault');
        if (activeScenario.checkCompletion) {
          const result = activeScenario.checkCompletion(s, this.ecs);
          if (result && result.complete) {
            if (result.message) this.state.addLog(`> ${result.message}`, true);
            this.pendingEndgame = {
              phase: result.victory ? 'VICTORY' : 'GAMEOVER',
              timer: 3.0,
              message: result.message,
            };
          } else if (result && result.message) {
            this.state.addLog(`> ${result.message}`);
          }
        }
      }

      // 3. Process 3-second endgame transition countdown
      if (this.pendingEndgame) {
        this.pendingEndgame.timer -= dt;
        if (this.pendingEndgame.phase === 'GAMEOVER') {
          // Rapid sinking into abyss
          s.player.depth = Math.min(280, s.player.depth + 0.8);
          if (Math.random() < 0.3) {
            s.particles.push({
              wx: s.player.wx + (Math.random() - 0.5) * 20,
              wy: s.player.wy + (Math.random() - 0.5) * 20,
              life: 25,
              maxLife: 25,
              color: '#AEEEEE',
              size: 2,
              vx: (Math.random() - 0.5) * 0.4,
              vy: (Math.random() - 0.5) * 0.4,
            });
          }
        }

        if (this.pendingEndgame.timer <= 0) {
          const targetPhase = this.pendingEndgame.phase;
          this.pendingEndgame = null;
          this.setPhase(targetPhase);
          return;
        }
      }

      // Continuous UI updates throttled to ~30 FPS (33ms)
      if (totalTime - lastUiUpdate >= 0.033) {
        lastUiUpdate = totalTime;
        this.state.notify();
      }
    });
  }

  private registerCoreEventListeners(): void {
    this.events.off('spawn:entity', this.spawnHandler);
    this.events.on<Entity>('spawn:entity', this.spawnHandler);

    this.events.off('play:sound', this.soundHandler);
    this.events.on<string>('play:sound', this.soundHandler);
  }

  public init(): void {
    this.input.init();
    this.loop.start();
  }

  public destroy(): void {
    this.loop.stop();
    this.input.destroy();
    this.events.clear();
    this.ecs.clear();
  }

  public setPhase(phase: GamePhase): void {
    this.state.setPhase(phase);
    if (phase === 'PAUSED' || phase === 'GAMEOVER' || phase === 'VICTORY') {
      this.loop.pause();
    } else if (phase === 'PLAYING') {
      this.loop.resume();
    }
  }

  public startScenario(scenarioId: string = 'wolfpack_assault'): void {
    this.state.clearLogs();
    this.pendingEndgame = null;
    const s = this.state.getState();
    s.activeScenarioId = scenarioId;
    s.stats = {
      startTime: Date.now(),
      torpedoesFired: 0,
      enemiesDestroyed: 0,
      destroyersSunk: 0,
      merchantsSunk: 0,
      tonnageSunk: 0,
      torpedoHits: 0,
      dudCount: 0,
      deckGunFired: 0,
      waypointsReached: 0,
    };
    s.particles = [];
    s.damageFlash = 0;

    const classData = s.player.classData;
    s.player.wx = 0;
    s.player.wy = 0;
    s.player.depth = 40;
    s.player.targetDepth = 40;
    s.player.speed = 0;
    s.player.targetSpeed = 0;
    s.player.heading = 0;
    s.player.targetHeading = 0;
    s.player.battery = s.settings.maxBattery;
    s.player.oxygen = s.settings.maxOxygen;
    s.player.crewAlive = classData.crew || 15;
    s.player.maxCrew = classData.crew || 15;
    s.player.dieselOn = false;
    s.player.hull = classData.hull;
    s.player.loadedTubes = classData.bowTubes || 6;
    s.player.maxTubes = classData.bowTubes || 6;
    s.player.torpedoAmmo = classData.torpedoCount || 24;
    s.player.tubes = classData.bowTubes || 6;
    s.player.deckGunAmmo = classData.deckGunAmmo;
    s.player.deckGunMode = false;
    s.player.periscopeMode = 0;
    s.player.torpedoReloadTimer = 0;
    s.player.allyOrder = 'SHADOW';

    s.sonar.angle = 0;
    s.sonar.radius = classData.sonarRadius;
    s.sonar.activePingMode = 0;

    this.hazardsSystem.resetTimers();

    const scenario = getScenarioById(scenarioId);
    scenario.setup(this.ecs, this.state);

    this.setPhase('PLAYING');
  }

  public setSubmarineClass(classId: string): void {
    const classData = SubmarineGameConfig.SUBMARINE_CLASSES[classId] || SubmarineGameConfig.SUBMARINE_CLASSES.GATO;
    this.state.mutate(s => {
      s.settings.subClass = classId;
      s.settings.crew = classData.crew;
      s.settings.maxBattery = classData.maxBattery;
      s.settings.maxOxygen = classData.maxOxygen;
      s.player.classData = classData;
      s.player.hull = classData.hull;
      s.player.loadedTubes = classData.bowTubes || 6;
      s.player.maxTubes = classData.bowTubes || 6;
      s.player.torpedoAmmo = classData.torpedoCount || 24;
      s.player.tubes = classData.bowTubes || 6;
      s.player.deckGunAmmo = classData.deckGunAmmo;
      s.player.battery = classData.maxBattery;
      s.player.oxygen = classData.maxOxygen;
      s.player.crewAlive = classData.crew;
      s.player.maxCrew = classData.crew;
      s.player.torpedoReloadTimer = 0;
    });
  }

  // --- Tactical Controls API ---
  public fireTorpedoSingle(): void {
    this.fireTorpedo('single');
  }

  public fireTorpedoSpread(): void {
    this.fireTorpedo('spread');
  }

  public fireTorpedoFull(): void {
    this.fireTorpedo('full');
  }

  public fireTorpedo(mode: 'single' | 'spread' | 'full' | boolean = 'single'): void {
    this.audio.play('click');
    const player = this.state.getState().player;
    const maxBow = player.maxTubes || player.classData.bowTubes || 6;
    const available = player.loadedTubes ?? player.tubes ?? 0;

    if (available <= 0) {
      if (player.torpedoAmmo <= 0) {
        this.state.addLog("! ALL TORPEDOES EXHAUSTED: NO AMMUNITION REMAINING!", true);
      } else {
        const secs = ((player.torpedoReloadTimer || 0) / 60).toFixed(1);
        this.state.addLog(`! ALL TUBES EMPTY: RELOADING... (${secs}s REMAINING)`, true);
      }
      return;
    }

    // Determine how many torpedoes to fire based on mode
    let toFire = 1;
    let modeLabel = 'SINGLE TORPEDO FIRED';

    if (mode === true || mode === 'spread') {
      const halfSalvo = Math.max(2, Math.ceil(maxBow / 2));
      toFire = Math.min(available, halfSalvo);
      modeLabel = `SPREAD SALVO LAUNCHED (${toFire} FISH)`;
    } else if (mode === 'full') {
      toFire = available;
      modeLabel = `FULL SALVO EXPENDED! (ALL ${toFire} TUBES)`;
    } else {
      toFire = 1;
      modeLabel = `TORPEDO FIRED BEARING ${Math.floor(player.heading)}°`;
    }

    // Deduct loaded tubes and total ammunition
    player.loadedTubes = Math.max(0, player.loadedTubes - toFire);
    player.torpedoAmmo = Math.max(0, player.torpedoAmmo - toFire);
    player.tubes = player.loadedTubes;
    this.state.getState().stats.torpedoesFired += toFire;

    // Start per-tube reload timer for next empty tube if reserve exists
    const crewEff = this.getCrewEfficiency();
    const baseReload = player.classData.tubeReloadTime || 240;
    if (
      player.torpedoReloadTimer <= 0 &&
      player.loadedTubes < maxBow &&
      player.torpedoAmmo > player.loadedTubes
    ) {
      player.torpedoReloadTimer = Math.max(40, Math.round(baseReload / crewEff));
    }

    // Launch torpedo entities with realistic fan spread
    for (let i = 0; i < toFire; i++) {
      let spreadAngle = 0;
      if (toFire > 1) {
        const fanStep = toFire >= 6 ? 2.2 : toFire >= 4 ? 2.8 : 3.5;
        spreadAngle = (i - (toFire - 1) / 2) * fanStep;
      }
      const headingErr = (Math.random() - 0.5) * 1.0;

      const torp = createTorpedo(
        `player_torp_${Date.now()}_${i}_${Math.random()}`,
        'PLAYER',
        player.wx,
        player.wy,
        (player.heading + spreadAngle + headingErr + 360) % 360,
        player.depth,
        player.classData.torpedoSpeed || SubmarineGameConfig.WEAPONS.TORPEDO.playerSpeed,
        SubmarineGameConfig.WEAPONS.TORPEDO.range,
        player.guidedMode
      );
      this.ecs.addEntity(torp);
    }

    this.audio.play('torpedo');
    const remainingReserve = Math.max(0, player.torpedoAmmo - player.loadedTubes);
    this.state.addLog(
      `> ${modeLabel} | [${player.loadedTubes}/${maxBow} READY, ${remainingReserve} RESERVE]`,
      true
    );
  }

  public pingSonar(): void {
    this.audio.play('click');
    const s = this.state.getState();
    if (s.player.battery >= 50) {
      s.player.battery -= 50;
      s.sonar.activePingMode = 180;
      this.audio.play('ping');
      this.state.addLog("ACTIVE SONAR PING TRANSMITTED!", true);
    } else {
      this.state.addLog("LOW BATTERY FOR ACTIVE SONAR", true);
    }
  }

  public setSpeed(target: number, logMsg?: string): void {
    this.audio.play('click');
    const player = this.state.getState().player;

    if (target > 0 && !player.dieselOn && player.battery <= 0) {
      this.state.addLog("! NO ELECTRICAL POWER: BATTERIES EXHAUSTED! BLOW TANKS TO SURFACE.", true);
      return;
    }

    this.state.mutate(s => {
      s.player.targetSpeed = target;
      if (logMsg) this.state.addLog(`TELEGRAPH: ${logMsg}`);
    });
  }

  public setHeading(delta: number, isAbsolute = false): void {
    this.audio.play('click');
    this.state.mutate(s => {
      if (isAbsolute) s.player.targetHeading = delta;
      else s.player.targetHeading = (s.player.targetHeading + delta + 360) % 360;
      this.state.addLog(`HELM: ${isAbsolute ? 'COURSE SET' : 'TARGET HDG'} ${Math.floor(s.player.targetHeading)}°`);
    });
  }

  public setDepth(targetOrDelta: number, isAbsolute = false): void {
    this.audio.play('click');
    this.state.mutate(s => {
      if (isAbsolute) s.player.targetDepth = targetOrDelta;
      else s.player.targetDepth = Math.max(0, s.player.targetDepth + targetOrDelta);

      if (s.player.targetDepth > 15 && s.player.periscopeMode > 0) {
        s.player.periscopeMode = 0;
        this.state.addLog("PERISCOPE AUTO-LOWERED FOR DIVE.");
      }

      const action =
        targetOrDelta === 0 && isAbsolute
          ? "BLOW TANKS TO SURFACE (0M)"
          : targetOrDelta === 15 && isAbsolute
          ? "PERISCOPE DEPTH TRANSFER (15M)"
          : targetOrDelta > 0
          ? `FLOODING TANKS (TARGET ${Math.floor(s.player.targetDepth)}M)`
          : `BLOWING TANKS (TARGET ${Math.floor(s.player.targetDepth)}M)`;
      this.state.addLog(`BALLAST: ${action}`);
    });
  }

  public toggleDeckGun(): void {
    this.audio.play('click');
    const player = this.state.getState().player;
    if (player.depth > 5) {
      player.targetDepth = 0;
      player.deckGunMode = true;
      this.state.addLog("BALLAST: BLOWING TANKS TO SURFACE & MAN DECK GUN!", true);
      return;
    }
    player.deckGunMode = !player.deckGunMode;
    this.state.addLog(player.deckGunMode ? "DECK GUN MANNED - READY TO FIRE (PRESS T OR CLICK FIRE)." : "DECK GUN SECURED.");
  }

  public fireDeckGun(): void {
    this.audio.play('click');
    const s = this.state.getState();
    const player = s.player;

    // Submerged check: Deck gun cannot be operated underwater
    if (player.depth > 5) {
      player.targetDepth = 0; // Natural hydrodynamic ballast surfacing
      this.state.addLog(`! BALLAST: CANNOT FIRE WHILE SUBMERGED (${Math.floor(player.depth)}m)! BLOWING TANKS TO SURFACE.`, true);
      return;
    }

    player.deckGunMode = true;

    if (player.deckGunAmmo <= 0) {
      this.state.addLog("DECK GUN: OUT OF AMMUNITION!", true);
      return;
    }

    if (player.deckGunTimer > 0) {
      const secs = (player.deckGunTimer / 60).toFixed(1);
      this.state.addLog(`! DECK GUN RELOADING... (${secs}s REMAINING)`, true);
      return;
    }

    // Find closest target within 450m (realistic manual visual deck gun range)
    let closestTarget: Entity | null = null;
    let minDist: number = SubmarineGameConfig.WEAPONS.DECK_GUN.range; // 450m
    const entities = this.ecs.getAllEntities();

    for (const t of entities) {
      if (
        !t.isDead &&
        (t.type === 'MERCHANT' || t.type === 'DESTROYER' || (t.type === 'ENEMY' && (t.getComponent<PositionComponent>('Position')?.depth || 0) <= 15))
      ) {
        const tPos = t.getComponent<PositionComponent>('Position')!;
        const d = Math.hypot(tPos.wx - player.wx, tPos.wy - player.wy);
        if (d < minDist) {
          minDist = d;
          closestTarget = t;
        }
      }
    }

    let fireAngle = player.heading;
    let targetLog = `BEARING ${Math.floor(fireAngle)}° (BLIND FIRE)`;

    const crewEff = this.getCrewEfficiency();

    if (closestTarget) {
      const tPos = closestTarget.getComponent<PositionComponent>('Position')!;
      const baseAngle = (Math.atan2(tPos.wy - player.wy, tPos.wx - player.wx) * (180 / Math.PI) + 90 + 360) % 360;
      const targetName = closestTarget.id || closestTarget.type;

      // Realistic ballistic dispersion: spread increases with range and crew fatigue
      const distRatio = minDist / SubmarineGameConfig.WEAPONS.DECK_GUN.range;
      const maxDispersionDeg = 9.0;
      const aimSpread = (Math.random() - 0.5) * maxDispersionDeg * distRatio / Math.max(0.5, crewEff);
      fireAngle = (baseAngle + aimSpread + 360) % 360;

      targetLog = `${targetName} [${Math.floor(minDist)}m]`;
    }

    const shell = createDeckGunShell(
      `shell_${Date.now()}_${Math.random()}`,
      player.wx,
      player.wy,
      fireAngle,
      SubmarineGameConfig.WEAPONS.DECK_GUN.range
    );
    this.ecs.addEntity(shell);

    // Single crisp naval cannon muzzle blast
    const mRad = (fireAngle - 90) * (Math.PI / 180);
    const muzzleX = player.wx + Math.cos(mRad) * 14;
    const muzzleY = player.wy + Math.sin(mRad) * 14;

    for (let m = 0; m < 6; m++) {
      const spread = (Math.random() - 0.5) * 0.4;
      const speed = 1.5 + Math.random() * 2.5;
      s.particles.push({
        wx: muzzleX,
        wy: muzzleY,
        vx: Math.cos(mRad + spread) * speed,
        vy: Math.sin(mRad + spread) * speed,
        life: 10 + Math.random() * 8,
        maxLife: 18,
        color: m < 3 ? '#FFFF88' : '#FF8800',
        size: 2.2,
      });
    }

    player.deckGunAmmo--;
    const ce = this.getCrewEfficiency();
    const baseReload = SubmarineGameConfig.WEAPONS.DECK_GUN.reloadTime || 180;
    player.deckGunTimer = Math.round(baseReload / ce); // ~3.0s with full crew, longer with fewer crew

    this.audio.play('deckGun');
    s.stats.deckGunFired++;
    const reloadSecs = (player.deckGunTimer / 60).toFixed(1);
    this.state.addLog(`> 4" ARTILLERY SALVO FIRED AT ${targetLog}! (RELOAD: ${reloadSecs}s)`, true);
  }

  public togglePeriscope(): void {
    this.audio.play('click');
    const player = this.state.getState().player;
    if (player.depth > 15) {
      this.state.addLog("TOO DEEP FOR PERISCOPE (MAX 15M)!", true);
      return;
    }
    player.periscopeMode = (player.periscopeMode + 1) % 3;
    if (player.periscopeMode === 0) this.state.addLog("PERISCOPE LOWERED.");
    else if (player.periscopeMode === 1) this.state.addLog("PERISCOPE RAISED (1x).");
    else this.state.addLog("PERISCOPE ZOOM (3x).");
  }

  public cyclePackOrder(): void {
    this.audio.play('click');
    const orders = ["SHADOW", "ATTACK", "DISENGAGE"];
    const cur = this.state.getState().player.allyOrder || "SHADOW";
    const next = orders[(orders.indexOf(cur) + 1) % orders.length];
    this.state.getState().player.allyOrder = next;
    this.state.addLog(`> RADIO U-47: FORMATION SET TO ${next}.`);
  }

  public crashDive(): void {
    this.audio.play('click');
    this.state.mutate(s => {
      s.player.targetDepth = 120;
      s.player.targetSpeed = s.player.classData.submergedSpeed || 12;
      this.state.addLog("CRASH DIVE! ALAAAARM!", true);
    });
    this.audio.play('alarm');
  }

  public surface(): void {
    this.setDepth(0, true);
  }

  public toggleDiesel(): void {
    this.audio.play('click');
    const player = this.state.getState().player;
    const snorkelDepth = player.classData.snorkelCapable ? 12 : 5;
    if (player.depth > snorkelDepth) {
      this.surface();
      this.state.addLog("BALLAST: BLOWING TANKS TO SURFACE FOR DIESEL ENGINES!", true);
      return;
    }
    player.dieselOn = !player.dieselOn;
    this.state.addLog(player.dieselOn ? "DIESEL ENGINES ENGAGED (CHARGING BATTERIES)." : "DIESEL ENGINES STOPPED.");
  }

  public evasiveManeuver(): void {
    this.audio.play('click');
    const player = this.state.getState().player;
    if (player.battery >= 50) {
      const maxSubmergedSpeed = player.classData.submergedSpeed || 9;
      player.targetSpeed = maxSubmergedSpeed;
      player.targetHeading = (player.heading + (Math.random() > 0.5 ? 45 : -45) + 360) % 360;
      player.targetDepth = Math.min(player.classData.crushDepthWarning || 90, player.depth + 30);
      player.battery -= 50;
      this.state.addLog("EVASIVE MANEUVERS!", true);
    } else {
      this.state.addLog("INSUFFICIENT BATTERY FOR EVASIVE!", true);
    }
  }

  public getCrewEfficiency(): number {
    const s = this.state.getSnapshot();
    const maxCrew = s.player.maxCrew || s.player.classData.crew || 15;
    const crewAlive = s.player.crewAlive !== undefined ? s.player.crewAlive : maxCrew;
    return Math.min(2.5, Math.max(0.08, crewAlive / maxCrew));
  }

  private bindInputEvents(): void {
    this.input.onAction('pause', () => {
      const phase = this.state.getSnapshot().phase;
      if (phase === 'PLAYING') this.setPhase('PAUSED');
      else if (phase === 'PAUSED') this.setPhase('PLAYING');
    });

    this.input.onAction('fire_torpedo_full', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') this.fireTorpedoFull();
    });

    this.input.onAction('fire_torpedo_spread', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') this.fireTorpedoSpread();
    });

    this.input.onAction('fire_torpedo_single', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') this.fireTorpedoSingle();
    });

    this.input.onAction('fire_torpedo', (e) => {
      if (this.state.getSnapshot().phase === 'PLAYING') {
        if (e?.ctrlKey || e?.altKey) {
          this.fireTorpedoFull();
        } else if (e?.shiftKey) {
          this.fireTorpedoSpread();
        } else {
          this.fireTorpedoSingle();
        }
      }
    });

    this.input.onAction('ping_sonar', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') this.pingSonar();
    });

    this.input.onAction('cycle_pack_order', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') this.cyclePackOrder();
    });

    this.input.onAction('toggle_deck_gun', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') this.fireDeckGun();
    });

    this.input.onAction('toggle_periscope', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') this.togglePeriscope();
    });

    this.input.onAction('all_stop', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') {
        this.setSpeed(SubmarineGameConfig.SPEED_STOP, 'ALL ENGINES STOP (0 KTS)');
      }
    });

    this.input.onAction('speed_slow', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') {
        this.setSpeed(SubmarineGameConfig.SPEED_SLOW, 'AHEAD SLOW (3 KTS)');
      }
    });

    this.input.onAction('speed_half', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') {
        this.setSpeed(SubmarineGameConfig.SPEED_HALF, 'AHEAD HALF (6 KTS)');
      }
    });

    this.input.onAction('speed_full', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') {
        this.setSpeed(SubmarineGameConfig.SPEED_FULL, 'AHEAD FULL (12 KTS)');
      }
    });

    this.input.onAction('speed_flank', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') {
        this.setSpeed(SubmarineGameConfig.SPEED_FLANK, 'AHEAD FLANK (18 KTS)');
      }
    });

    this.input.onAction('speed_step_up', () => {
      if (this.state.getSnapshot().phase !== 'PLAYING') return;
      const p = this.state.getState().player;
      const speeds = [
        SubmarineGameConfig.SPEED_STOP,
        SubmarineGameConfig.SPEED_SLOW,
        SubmarineGameConfig.SPEED_HALF,
        SubmarineGameConfig.SPEED_FULL,
        SubmarineGameConfig.SPEED_FLANK,
      ];
      const names = ["ALL ENGINES STOP (0 KTS)", "AHEAD SLOW (3 KTS)", "AHEAD HALF (6 KTS)", "AHEAD FULL (12 KTS)", "AHEAD FLANK (18 KTS)"];
      let nextIdx = speeds.findIndex(s => s > p.targetSpeed + 0.1);
      if (nextIdx === -1) nextIdx = speeds.length - 1;
      this.setSpeed(speeds[nextIdx], names[nextIdx]);
    });

    this.input.onAction('speed_step_down', () => {
      if (this.state.getSnapshot().phase !== 'PLAYING') return;
      const p = this.state.getState().player;
      const speeds = [
        SubmarineGameConfig.SPEED_STOP,
        SubmarineGameConfig.SPEED_SLOW,
        SubmarineGameConfig.SPEED_HALF,
        SubmarineGameConfig.SPEED_FULL,
        SubmarineGameConfig.SPEED_FLANK,
      ];
      const names = ["ALL ENGINES STOP (0 KTS)", "AHEAD SLOW (3 KTS)", "AHEAD HALF (6 KTS)", "AHEAD FULL (12 KTS)", "AHEAD FLANK (18 KTS)"];
      let prevIdx = -1;
      for (let i = speeds.length - 1; i >= 0; i--) {
        if (speeds[i] < p.targetSpeed - 0.1) {
          prevIdx = i;
          break;
        }
      }
      if (prevIdx === -1) prevIdx = 0;
      this.setSpeed(speeds[prevIdx], names[prevIdx]);
    });

    this.input.onAction('crash_dive', () => {
      if (this.state.getSnapshot().phase === 'PLAYING') this.crashDive();
    });

    // Continuous steer/depth
    this.input.whileHeld('turn_port', () => {
      if (this.state.getSnapshot().phase !== 'PLAYING') return;
      const ce = this.getCrewEfficiency();
      this.state.getState().player.targetHeading =
        (this.state.getState().player.targetHeading - 0.6 * ce + 360) % 360;
    });

    this.input.whileHeld('turn_starboard', () => {
      if (this.state.getSnapshot().phase !== 'PLAYING') return;
      const ce = this.getCrewEfficiency();
      this.state.getState().player.targetHeading =
        (this.state.getState().player.targetHeading + 0.6 * ce + 360) % 360;
    });

    this.input.whileHeld('rise', () => {
      if (this.state.getSnapshot().phase !== 'PLAYING') return;
      const ce = this.getCrewEfficiency();
      const p = this.state.getState().player;
      p.targetDepth = Math.max(0, p.targetDepth - 0.4 * ce);
    });

    this.input.whileHeld('dive', () => {
      if (this.state.getSnapshot().phase !== 'PLAYING') return;
      const ce = this.getCrewEfficiency();
      const p = this.state.getState().player;
      p.targetDepth = Math.min(180, p.targetDepth + 0.4 * ce);
      if (p.depth > 15 && p.periscopeMode > 0) p.periscopeMode = 0;
    });
  }

  private updatePlayerMovement(): void {
    const player = this.state.getState().player;
    const ce = this.getCrewEfficiency();
    const turnRateMult = player.classData.turnRateMultiplier || 1.0;
    const scale = SubmarineGameConfig.MOVE_SPEED_SCALE;

    // Heading Inertia
    let headingDiff = (player.targetHeading - player.heading + 360) % 360;
    if (headingDiff > 180) headingDiff -= 360;
    if (Math.abs(headingDiff) > 0.05) {
      player.heading = (player.heading + Math.sign(headingDiff) * Math.min(Math.abs(headingDiff), 0.6 * ce * turnRateMult) + 360) % 360;
    } else {
      player.heading = player.targetHeading;
    }

    // Depth Transition
    const depthDiff = player.targetDepth - player.depth;
    if (Math.abs(depthDiff) > 0.2) {
      player.depth += Math.sign(depthDiff) * Math.min(Math.abs(depthDiff), 0.35 * ce);
    } else {
      player.depth = player.targetDepth;
    }

    // Speed response
    if (Math.abs(player.targetSpeed - player.speed) > 0.1) {
      player.speed += (player.targetSpeed - player.speed) * 0.04;
    } else {
      player.speed = player.targetSpeed;
    }

    // World Coordinates update
    const radHeading = (player.heading - 90) * (Math.PI / 180);
    player.wx += Math.cos(radHeading) * player.speed * scale;
    player.wy += Math.sin(radHeading) * player.speed * scale;

    // Bounds
    const playerBound = SubmarineGameConfig.WORLD_SIZE / 2 - 100;
    if (Math.abs(player.wx) > playerBound || Math.abs(player.wy) > playerBound) {
      player.wx = Math.max(-playerBound, Math.min(playerBound, player.wx));
      player.wy = Math.max(-playerBound, Math.min(playerBound, player.wy));
      player.targetSpeed = 0;
    }
  }
}

// Global Singleton export for easy access across React UI
export const gameInstance = new SubmarineGame();
