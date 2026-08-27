// src/game/SubmarineGameState.ts
import { SubmarineGameConfig, type SubmarineClassConfig } from './GameConfig';

export type GamePhase = "MENU" | "PLAYING" | "PAUSED" | "GAMEOVER" | "TUTORIAL" | "VICTORY" | "SCENARIOS";

export interface GameSettings {
  subClass: string;
  difficulty: string;
  allyEnabled: boolean;
  crew: number;
  maxBattery: number;
  maxOxygen: number;
  currentScenarioId?: string;
}

export interface PlayerData {
  wx: number;
  wy: number;
  depth: number;
  targetDepth: number;
  speed: number;
  targetSpeed: number;
  heading: number;
  targetHeading: number;
  battery: number;
  oxygen: number;
  crewAlive: number;
  maxCrew: number;
  crewHealth?: number;
  dieselOn: boolean;
  hull: number;
  loadedTubes: number;
  maxTubes: number;
  torpedoAmmo: number;
  tubes: number;
  torpedoReloadTimer: number;
  deckGunAmmo: number;
  deckGunMode: boolean;
  deckGunTimer: number;
  periscopeMode: number;
  allyOrder: string;
  classData: SubmarineClassConfig;
  guidedMode?: boolean;
}

export interface SonarState {
  angle: number;
  radius: number;
  cx: number;
  cy: number;
  activePingMode: number;
}

export interface GameStats {
  startTime: number;
  torpedoesFired: number;
  enemiesDestroyed: number;
  destroyersSunk: number;
  merchantsSunk: number;
  tonnageSunk: number;
  torpedoHits: number;
  dudCount: number;
  deckGunFired: number;
  waypointsReached: number;
}

export interface Particle {
  wx: number;
  wy: number;
  vx?: number;
  vy?: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  isPingWave?: boolean;
  maxRadius?: number;
}

export interface SubmarineGameState {
  phase: GamePhase;
  settings: GameSettings;
  player: PlayerData;
  sonar: SonarState;
  stats: GameStats;
  particles: Particle[];
  damageFlash: number;
  activeScenarioId?: string;
}

export function createInitialSubmarineState(subClassId: string = "GATO"): SubmarineGameState {
  const classData = SubmarineGameConfig.SUBMARINE_CLASSES[subClassId] || SubmarineGameConfig.SUBMARINE_CLASSES.GATO;

  return {
    phase: "MENU",
    settings: {
      subClass: subClassId,
      difficulty: "EASY",
      allyEnabled: true,
      crew: classData.crew,
      maxBattery: classData.maxBattery,
      maxOxygen: classData.maxOxygen,
    },
    player: {
      wx: 0,
      wy: 0,
      depth: 40,
      targetDepth: 40,
      speed: 0,
      targetSpeed: 0,
      heading: 0,
      targetHeading: 0,
      battery: classData.maxBattery,
      oxygen: classData.maxOxygen,
      crewAlive: classData.crew || 15,
      maxCrew: classData.crew || 15,
      crewHealth: 100,
      dieselOn: false,
      hull: classData.hull,
      loadedTubes: classData.bowTubes || 6,
      maxTubes: classData.bowTubes || 6,
      torpedoAmmo: classData.torpedoCount || 24,
      tubes: classData.bowTubes || 6,
      torpedoReloadTimer: 0,
      deckGunAmmo: classData.deckGunAmmo,
      deckGunMode: false,
      deckGunTimer: 0,
      periscopeMode: 0,
      allyOrder: "SHADOW",
      classData,
    },
    sonar: {
      angle: 0,
      radius: classData.sonarRadius,
      cx: SubmarineGameConfig.SONAR_CENTER_X,
      cy: SubmarineGameConfig.SONAR_CENTER_Y,
      activePingMode: 0,
    },
    stats: {
      startTime: 0,
      torpedoesFired: 0,
      enemiesDestroyed: 0,
      destroyersSunk: 0,
      merchantsSunk: 0,
      tonnageSunk: 0,
      torpedoHits: 0,
      dudCount: 0,
      deckGunFired: 0,
      waypointsReached: 0,
    },
    particles: [],
    damageFlash: 0,
  };
}
