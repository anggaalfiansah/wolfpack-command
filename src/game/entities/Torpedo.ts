// src/game/entities/Torpedo.ts
import {
  Entity,
  PositionComponent,
  MovementComponent,
  RenderableComponent,
  CollisionComponent,
} from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';

export function createTorpedo(
  id: string,
  owner: string, // 'PLAYER' | 'ALLY' | 'ENEMY'
  wx: number,
  wy: number,
  heading: number,
  depth: number,
  speed: number = SubmarineGameConfig.WEAPONS.TORPEDO.playerSpeed,
  range: number = SubmarineGameConfig.WEAPONS.TORPEDO.range,
  isGuided: boolean = false
): Entity {
  const entity = new Entity(id, 'TORPEDO', owner);

  const color =
    owner === 'PLAYER'
      ? SubmarineGameConfig.COLOR_NEON
      : owner === 'ALLY'
      ? SubmarineGameConfig.COLOR_ALLY
      : SubmarineGameConfig.COLOR_WARNING;

  entity.addComponent(new PositionComponent(wx, wy, depth));
  entity.addComponent(new MovementComponent(heading, heading, speed, speed, depth, 0.8, 0, 1.0));
  entity.addComponent(new CollisionComponent(15, 'PROJECTILE', ['PLAYER', 'ENEMY', 'NEUTRAL']));
  entity.addComponent(
    new RenderableComponent(1.0, true, color, 4, 8, 2, 'TORPEDO', {
      distanceToLive: range,
      guided: isGuided,
    })
  );

  return entity;
}
