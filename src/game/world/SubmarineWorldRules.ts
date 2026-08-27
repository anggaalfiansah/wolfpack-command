// src/game/world/SubmarineWorldRules.ts
import { WorldGenerator, type SpawnRule, type EntitySystem } from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';
import { createRock, createIceberg, createTrench } from '../entities/EnvironmentObject';
import { createAlliedSubmarine } from '../entities/AlliedSubmarine';
import { createMerchant } from '../entities/Merchant';
import { createDestroyer } from '../entities/Destroyer';
import { createEnemySubmarine } from '../entities/EnemySubmarine';
import type { GameSettings } from '../SubmarineGameState';

export class SubmarineWorldRules {
  private generator: WorldGenerator;

  constructor() {
    this.generator = new WorldGenerator(SubmarineGameConfig.WORLD_SIZE);
  }

  generateDefaultWorld(settings: GameSettings, entitySystem: EntitySystem): void {
    entitySystem.clear();

    // 1. Reefs / Rocks
    const envRules: SpawnRule[] = [
      {
        type: 'ROCK',
        count: 90,
        minDistFromCenter: 250,
        factory: (wx, wy, i) => {
          const radius = 20 + Math.random() * 50;
          const topDepth = 30 + Math.random() * 220;
          return createRock(`rock_${i}`, wx, wy, radius, topDepth);
        },
      },
      {
        type: 'ICEBERG',
        count: 45,
        minDistFromCenter: 250,
        factory: (wx, wy, i) => {
          const radius = 25 + Math.random() * 70;
          const bottomDepth = 10 + Math.random() * 60;
          return createIceberg(`iceberg_${i}`, wx, wy, radius, bottomDepth);
        },
      },
      {
        type: 'TRENCH',
        count: 12,
        minDistFromCenter: 350,
        maxRange: SubmarineGameConfig.WORLD_SIZE * 0.8,
        factory: (wx, wy, i) => {
          const radius = 200 + Math.random() * 200;
          return createTrench(`trench_${i}`, wx, wy, radius);
        },
      },
    ];
    this.generator.generateSpawns(envRules, entitySystem);

    // 2. Ally
    if (settings.allyEnabled) {
      entitySystem.addEntity(createAlliedSubmarine('U-47', 500, 400, 40));
    }

    const diffKey = settings.difficulty as keyof typeof SubmarineGameConfig.DIFFICULTY;
    const diffSetting = SubmarineGameConfig.DIFFICULTY[diffKey] || SubmarineGameConfig.DIFFICULTY.EASY;

    // 3. Convoy
    const convoyTarget = this.generator.getSafePosition(SubmarineGameConfig.WORLD_SIZE * 0.75, 1200);
    const convoySpeed = 8 + Math.random() * 2;

    const { center: convoyCenter, heading: convoyHeading } = this.generator.generateFormation(
      {
        type: 'MERCHANT',
        count: diffSetting.merchantCount,
        centerRange: SubmarineGameConfig.WORLD_SIZE * 0.7,
        minDistFromCenter: 1000,
        spacing: 180,
        factory: (wx, wy, heading, i) => {
          const isLarge = Math.random() > 0.5;
          return createMerchant(
            `MERCHANT-${i + 1}`,
            wx,
            wy,
            heading,
            convoySpeed,
            convoyTarget.wx,
            convoyTarget.wy,
            isLarge
          );
        },
      },
      entitySystem
    );

    // 4. Destroyer Escorts around Convoy
    for (let i = 0; i < diffSetting.destroyerCount; i++) {
      const offsetDist = 300 + Math.random() * 300;
      const angleOffset = Math.random() * 360 * (Math.PI / 180);
      const dwx = convoyCenter.wx + Math.cos(angleOffset) * offsetDist;
      const dwy = convoyCenter.wy + Math.sin(angleOffset) * offsetDist;

      entitySystem.addEntity(
        createDestroyer(
          `ESCORT-${i + 1}`,
          dwx,
          dwy,
          convoyHeading,
          convoySpeed + 4,
          convoyCenter.wx,
          convoyCenter.wy
        )
      );
    }

    // 5. Enemy Submarines
    for (let i = 0; i < diffSetting.enemySubCount; i++) {
      const pos = this.generator.getSafePosition(SubmarineGameConfig.WORLD_SIZE * 0.85, 1200);
      const depth = 40 + Math.random() * 150;
      entitySystem.addEntity(createEnemySubmarine(`SUB-${i + 1}`, pos.wx, pos.wy, depth));
    }
  }
}
