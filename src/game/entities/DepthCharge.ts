// src/game/entities/DepthCharge.ts
import {
  Entity,
  PositionComponent,
  MovementComponent,
  RenderableComponent,
  CollisionComponent,
} from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';

export function createDepthCharge(
  id: string,
  wx: number,
  wy: number,
  targetDepth: number
): Entity {
  const entity = new Entity(id, 'DEPTH_CHARGE', 'ENEMY');

  entity.addComponent(new PositionComponent(wx, wy, 0));
  entity.addComponent(new MovementComponent(0, 0, 0, 0, targetDepth, 0, 0.8, 1.0));
  entity.addComponent(new CollisionComponent(30, 'PROJECTILE', ['PLAYER']));
  entity.addComponent(
    new RenderableComponent(1.0, true, SubmarineGameConfig.COLOR_WARNING, 3, 3, 3, 'DEPTH_CHARGE', {
      pingTimer: 120 + Math.random() * 60,
      targetDepth,
    })
  );

  return entity;
}
