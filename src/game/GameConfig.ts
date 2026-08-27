// src/game/GameConfig.ts

export type SubmarineClassConfig = {
  id: string;
  name: string;
  classTitle: string;
  country: string;
  surfaceSpeed: number;
  submergedSpeed: number;
  hull: number;
  tubes: number;
  bowTubes: number;
  tubeReloadTime: number;
  torpedoCount: number;
  torpedoSpeed: number;
  maxBattery: number;
  maxOxygen: number;
  crew: number;
  crushDepthWarning: number;
  crushDepthDamage: number;
  maxSafeDepth: number;
  sonarRadius: number;
  turnRateMultiplier: number;
  noiseMultiplier: number;
  deckGunAmmo: number;
  dudRate: number;
  snorkelCapable: boolean;
  description: string;
};

export const SubmarineGameConfig = {
  // Modern Neon Green CRT Color Palette
  COLOR_BG: "#001500",
  COLOR_NEON: "#39FF14",
  COLOR_DARK: "#003300",
  COLOR_WARNING: "#FF3333",
  COLOR_ICE: "#AEEEEE",
  COLOR_ALLY: "#00FFFF",
  COLOR_YELLOW: "#FFFF00",
  COLOR_WATER: "#002200",

  WORLD_SIZE: 6000,
  SONAR_RADIUS: 290,
  SONAR_CENTER_X: 300,
  SONAR_CENTER_Y: 300,

  MOVE_SPEED_SCALE: 0.06,

  WEAPONS: {
    TORPEDO: {
      playerSpeed: 42,
      enemySpeed: 40,
      damage: 120,
      range: 2500,
      turnRate: 0.8
    },
    DECK_GUN: {
      speed: 120, // Crisp visible ballistic tracer round (~200m/s scaled)
      damage: 45,
      range: 550, // Close-quarters visual engagement limit (550m)
      reloadTime: 180 // Ticks (~3.0s manual crew reload cycle)
    },
    DEPTH_CHARGE: {
      damage: 180,
      blastRadius: 90,
      sinkSpeed: 2
    }
  },

  SPEED_STOP: 0,
  SPEED_SLOW: 3,
  SPEED_HALF: 6,
  SPEED_FULL: 12,
  SPEED_FLANK: 18,

  SUBMARINE_CLASSES: {
    GATO: {
      id: "GATO",
      name: "USS GATO",
      classTitle: "FLEET SUBMARINE",
      country: "US NAVY",
      surfaceSpeed: 20,
      submergedSpeed: 9,
      hull: 100,
      tubes: 10,
      bowTubes: 6,
      tubeReloadTime: 260,
      torpedoCount: 24,
      torpedoSpeed: 46,
      maxBattery: 2000,
      maxOxygen: 8000,
      crew: 15,
      crushDepthWarning: 90,
      crushDepthDamage: 120,
      maxSafeDepth: 150,
      sonarRadius: 220,
      turnRateMultiplier: 0.9,
      noiseMultiplier: 1.2,
      deckGunAmmo: 150,
      dudRate: 0.12,
      snorkelCapable: false,
      description: "BALANCED FLEET SUB, HEAVY TORPEDO LOAD, SHALLOW DIVE"
    },
    VIIC: {
      id: "VIIC",
      name: "TYPE VIIC",
      classTitle: "U-BOAT",
      country: "KRIEGSMARINE",
      surfaceSpeed: 17,
      submergedSpeed: 7,
      hull: 80,
      tubes: 5,
      bowTubes: 4,
      tubeReloadTime: 240,
      torpedoCount: 14,
      torpedoSpeed: 44,
      maxBattery: 1500,
      maxOxygen: 6000,
      crew: 10,
      crushDepthWarning: 150,
      crushDepthDamage: 200,
      maxSafeDepth: 250,
      sonarRadius: 260,
      turnRateMultiplier: 1.3,
      noiseMultiplier: 0.6,
      deckGunAmmo: 120,
      dudRate: 0.08,
      snorkelCapable: false,
      description: "AGILE & QUIET, DEEP DIVING CAPABILITY, LIMITED ORDNANCE"
    },
    XXI: {
      id: "XXI",
      name: "TYPE XXI",
      classTitle: "ELEKTROBOOT",
      country: "KRIEGSMARINE",
      surfaceSpeed: 15,
      submergedSpeed: 17,
      hull: 120,
      tubes: 6,
      bowTubes: 6,
      tubeReloadTime: 140,
      torpedoCount: 23,
      torpedoSpeed: 44,
      maxBattery: 4000,
      maxOxygen: 10000,
      crew: 12,
      crushDepthWarning: 200,
      crushDepthDamage: 280,
      maxSafeDepth: 330,
      sonarRadius: 240,
      turnRateMultiplier: 1.1,
      noiseMultiplier: 0.8,
      deckGunAmmo: 80,
      dudRate: 0.05,
      snorkelCapable: true,
      description: "REVOLUTIONARY DESIGN, FAST SUBMERGED, SNORKEL EQUIPPED"
    },
    I400: {
      id: "I400",
      name: "I-400 CLASS",
      classTitle: "CRUISER SUBMARINE",
      country: "IMPERIAL NAVY",
      surfaceSpeed: 18,
      submergedSpeed: 6,
      hull: 150,
      tubes: 8,
      bowTubes: 8,
      tubeReloadTime: 300,
      torpedoCount: 20,
      torpedoSpeed: 48,
      maxBattery: 3000,
      maxOxygen: 12000,
      crew: 20,
      crushDepthWarning: 70,
      crushDepthDamage: 100,
      maxSafeDepth: 100,
      sonarRadius: 200,
      turnRateMultiplier: 0.7,
      noiseMultiplier: 1.5,
      deckGunAmmo: 200,
      dudRate: 0.03,
      snorkelCapable: false,
      description: "GIANT CARRIER SUB, MAXIMUM HULL & AMMO, SLOW & SHALLOW DIVE"
    }
  } as Record<string, SubmarineClassConfig>,

  DIFFICULTY: {
    EASY: {
      enemySubCount: 2,
      merchantCount: 4,
      destroyerCount: 1,
      enemyReload: 1400,
      enemyAimSpread: 25,
      damageTakenMult: 0.7,
      detectionRangeMult: 0.8,
      label: "EASY"
    },
    NORMAL: {
      enemySubCount: 3,
      merchantCount: 5,
      destroyerCount: 2,
      enemyReload: 950,
      enemyAimSpread: 16,
      damageTakenMult: 1.0,
      detectionRangeMult: 1.0,
      label: "NORMAL"
    },
    HARD: {
      enemySubCount: 5,
      merchantCount: 6,
      destroyerCount: 3,
      enemyReload: 650,
      enemyAimSpread: 8,
      damageTakenMult: 1.5,
      detectionRangeMult: 1.3,
      label: "HARD"
    }
  },

  DEFAULT_CONFIG: {
    subClass: "GATO" as string,
    difficulty: "EASY" as string,
    allyEnabled: true as boolean
  }
} as const;
