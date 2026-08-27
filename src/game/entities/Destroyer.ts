// src/game/entities/Destroyer.ts
import {
  Entity,
  PositionComponent,
  MovementComponent,
  HealthComponent,
  WeaponsComponent,
  AIStateComponent,
  RenderableComponent,
  CollisionComponent,
} from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';

export function createDestroyer(
  id: string,
  wx: number,
  wy: number,
  heading: number,
  speed: number,
  patrolCenterWx: number,
  patrolCenterWy: number
): Entity {
  const entity = new Entity(id, 'DESTROYER', 'ENEMY');

  entity.addComponent(new PositionComponent(wx, wy, 0));
  entity.addComponent(
    new MovementComponent(
      heading,
      heading,
      speed,
      speed,
      0, // surface
      1.5, // turnRate for tight combat pursuit
      0,
      0.04
    )
  );
  entity.addComponent(new HealthComponent(120, 120));
  entity.addComponent(new WeaponsComponent(0, 0, 0, 200, 0, true, 0));
  entity.addComponent(
    new AIStateComponent(
      'PATROL',
      false,
      0,
      0,
      0,
      0,
      false,
      undefined,
      undefined,
      0,
      0,
      null,
      patrolCenterWx,
      patrolCenterWy
    )
  );
  entity.addComponent(new CollisionComponent(25, 'ENEMY', ['PROJECTILE']));
  entity.addComponent(
    new RenderableComponent(0.0, true, SubmarineGameConfig.COLOR_WARNING, 20, 40, 5.0, 'DESTROYER', {
      pingTimer: Math.floor(Math.random() * 200),
    })
  );

  return entity;
}
