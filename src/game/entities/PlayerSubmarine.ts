// src/game/entities/PlayerSubmarine.ts
import {
  Entity,
  PositionComponent,
  MovementComponent,
  HealthComponent,
  WeaponsComponent,
  SonarComponent,
  RenderableComponent,
  CollisionComponent,
} from '../../engine';
import { SubmarineGameConfig, type SubmarineClassConfig } from '../GameConfig';

export function createPlayerSubmarine(
  classData: SubmarineClassConfig = SubmarineGameConfig.SUBMARINE_CLASSES.GATO
): Entity {
  const entity = new Entity('player', 'PLAYER', 'PLAYER');

  entity.addComponent(new PositionComponent(0, 0, 40));
  entity.addComponent(
    new MovementComponent(
      0, // heading
      0, // targetHeading
      0, // speed
      0, // targetSpeed
      40, // targetDepth
      0.6 * classData.turnRateMultiplier,
      0.35,
      0.04
    )
  );
  entity.addComponent(new HealthComponent(classData.hull, classData.hull));
  entity.addComponent(
    new WeaponsComponent(
      classData.torpedoCount,
      classData.torpedoCount,
      0,
      classData.deckGunAmmo,
      0,
      false,
      0
    )
  );
  entity.addComponent(
    new SonarComponent(
      classData.noiseMultiplier,
      true,
      false,
      classData.maxBattery,
      classData.maxBattery,
      classData.maxOxygen,
      classData.maxOxygen
    )
  );
  entity.addComponent(new CollisionComponent(20, 'PLAYER', ['ENVIRONMENT', 'PROJECTILE']));
  entity.addComponent(
    new RenderableComponent(1.0, true, SubmarineGameConfig.COLOR_NEON, 15, 25, 4.4, 'SUBMARINE')
  );

  return entity;
}
