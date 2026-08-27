// src/game/entities/Merchant.ts
import {
  Entity,
  PositionComponent,
  MovementComponent,
  HealthComponent,
  AIStateComponent,
  RenderableComponent,
  CollisionComponent,
} from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';

export function createMerchant(
  id: string,
  wx: number,
  wy: number,
  heading: number,
  speed: number,
  targetWx: number,
  targetWy: number,
  isLarge: boolean = false
): Entity {
  const entity = new Entity(id, 'MERCHANT', 'NEUTRAL');

  const hull = isLarge ? 90 : 50;
  const tonnage = isLarge ? 5000 : 2000;

  entity.addComponent(new PositionComponent(wx, wy, 0));
  entity.addComponent(
    new MovementComponent(
      heading,
      heading,
      speed,
      speed,
      0, // depth is always surface
      0.5,
      0,
      0.04
    )
  );
  entity.addComponent(new HealthComponent(hull, hull));
  entity.addComponent(
    new AIStateComponent(
      'CONVOY',
      false,
      0,
      0,
      0,
      0,
      false,
      targetWx,
      targetWy,
      200 + Math.floor(Math.random() * 300), // zigzagTimer
      0
    )
  );
  entity.addComponent(new CollisionComponent(25, 'NEUTRAL', ['PROJECTILE']));
  entity.addComponent(
    new RenderableComponent(0.0, true, SubmarineGameConfig.COLOR_YELLOW, 20, 35, 8.0, 'MERCHANT', {
      tonnage,
      isLarge,
    })
  );

  return entity;
}
