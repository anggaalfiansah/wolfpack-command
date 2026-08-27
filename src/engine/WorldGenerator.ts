// src/engine/WorldGenerator.ts
import { Entity, EntitySystem } from './EntitySystem';

export interface SpawnRule {
  type: string;
  count: number;
  minDistFromCenter?: number;
  maxRange?: number;
  factory: (wx: number, wy: number, index: number) => Entity;
}

export interface FormationRule {
  type: string;
  count: number;
  centerRange?: number;
  minDistFromCenter?: number;
  spacing?: number;
  factory: (wx: number, wy: number, heading: number, index: number) => Entity;
}

export class WorldGenerator {
  public worldSize: number;

  constructor(worldSize: number = 6000) {
    this.worldSize = worldSize;
  }

  getSafePosition(
    maxRange: number = this.worldSize,
    minDistFromCenter: number = 250,
    centerX: number = 0,
    centerY: number = 0
  ): { wx: number; wy: number } {
    let wx: number;
    let wy: number;
    let dist: number;
    let attempts = 0;

    do {
      wx = centerX + (Math.random() - 0.5) * maxRange;
      wy = centerY + (Math.random() - 0.5) * maxRange;
      dist = Math.hypot(wx - centerX, wy - centerY);
      attempts++;
    } while (dist < minDistFromCenter && attempts < 100);

    return { wx, wy };
  }

  generateSpawns(rules: SpawnRule[], entitySystem: EntitySystem): void {
    for (const rule of rules) {
      const maxRange = rule.maxRange ?? this.worldSize;
      const minDist = rule.minDistFromCenter ?? 250;

      for (let i = 0; i < rule.count; i++) {
        const pos = this.getSafePosition(maxRange, minDist);
        const entity = rule.factory(pos.wx, pos.wy, i);
        entitySystem.addEntity(entity);
      }
    }
  }

  generateFormation(rule: FormationRule, entitySystem: EntitySystem): { center: { wx: number; wy: number }; heading: number } {
    const center = this.getSafePosition(rule.centerRange ?? this.worldSize * 0.7, rule.minDistFromCenter ?? 1000);
    const heading = Math.floor(Math.random() * 360);
    const spacing = rule.spacing ?? 180;
    const radH = (heading - 90) * (Math.PI / 180);

    for (let i = 0; i < rule.count; i++) {
      const offsetDist = i * -spacing;
      const wx = center.wx + Math.cos(radH) * offsetDist;
      const wy = center.wy + Math.sin(radH) * offsetDist;

      const entity = rule.factory(wx, wy, heading, i);
      entitySystem.addEntity(entity);
    }

    return { center, heading };
  }
}
