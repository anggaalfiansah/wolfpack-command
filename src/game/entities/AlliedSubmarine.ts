// src/game/entities/AlliedSubmarine.ts
import {
  Entity,
  PositionComponent,
  MovementComponent,
  HealthComponent,
  WeaponsComponent,
  AIStateComponent,
  SonarComponent,
  RenderableComponent,
  CollisionComponent,
} from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';

export function createAlliedSubmarine(
  id: string = 'U-47',
  wx: number = 500,
  wy: number = 400,
  initialDepth: number = 40
): Entity {
  const entity = new Entity(id, 'ALLY', 'ALLY');

  entity.addComponent(new PositionComponent(wx, wy, initialDepth));
  entity.addComponent(
    new MovementComponent(
      0, // heading
      0, // targetHeading
      2, // speed
      2, // targetSpeed
      initialDepth,
      0.4,
      0.35,
      0.04
    )
  );
  entity.addComponent(new HealthComponent(100, 100));
  entity.addComponent(new WeaponsComponent(5, 5, 0, 0, 0, false, 0));
  entity.addComponent(new AIStateComponent('SHADOW', false, 0, 0, 0, 0, false, undefined, undefined, 0, 0, null, undefined, undefined, undefined, 'SHADOW'));
  entity.addComponent(new SonarComponent(1.0, true, false, 2000, 2000, 8000, 8000));
  entity.addComponent(new CollisionComponent(20, 'ALLY', ['PROJECTILE']));
  entity.addComponent(
    new RenderableComponent(1.0, true, SubmarineGameConfig.COLOR_ALLY, 15, 22, 4.0, 'SUBMARINE')
  );

  return entity;
}
