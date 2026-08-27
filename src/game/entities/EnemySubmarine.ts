// src/game/entities/EnemySubmarine.ts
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

export function createEnemySubmarine(
  id: string,
  wx: number,
  wy: number,
  initialDepth: number = 50
): Entity {
  const entity = new Entity(id, 'ENEMY', 'ENEMY');

  entity.addComponent(new PositionComponent(wx, wy, initialDepth));
  entity.addComponent(
    new MovementComponent(
      Math.floor(Math.random() * 360),
      0,
      4.0 + Math.random() * 3.5,
      4.0,
      initialDepth,
      0.3,
      0.5,
      0.04
    )
  );
  entity.addComponent(new HealthComponent(100, 100));
  entity.addComponent(new WeaponsComponent(5, 5, 0, 0, 0, false, 0));
  entity.addComponent(
    new AIStateComponent(
      'PATROL',
      false, // alerted
      0,     // alertTimer
      Math.floor(Math.random() * 150) // patrolTimer
    )
  );
  entity.addComponent(new SonarComponent(1.0, true, false, 2000, 3000, 8000, 10000));
  entity.addComponent(new CollisionComponent(20, 'ENEMY', ['PROJECTILE']));
  entity.addComponent(
    new RenderableComponent(0.0, true, SubmarineGameConfig.COLOR_WARNING, 15, 22, 4.0, 'SUBMARINE')
  );

  return entity;
}
