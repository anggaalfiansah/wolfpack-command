// src/game/entities/EnvironmentObject.ts
import {
  Entity,
  PositionComponent,
  RenderableComponent,
  CollisionComponent,
} from '../../engine';

export function createRock(
  id: string,
  wx: number,
  wy: number,
  radius: number,
  topDepth: number
): Entity {
  const entity = new Entity(id, 'ROCK', 'ENVIRONMENT');
  entity.addComponent(new PositionComponent(wx, wy, topDepth));
  entity.addComponent(new CollisionComponent(radius, 'ENVIRONMENT', ['PLAYER'], true, topDepth, undefined));
  entity.addComponent(new RenderableComponent(0.1, true, undefined, radius, radius, radius, 'ROCK', { topDepth }));
  return entity;
}

export function createIceberg(
  id: string,
  wx: number,
  wy: number,
  radius: number,
  bottomDepth: number
): Entity {
  const entity = new Entity(id, 'ICEBERG', 'ENVIRONMENT');
  entity.addComponent(new PositionComponent(wx, wy, 0));
  entity.addComponent(new CollisionComponent(radius, 'ENVIRONMENT', ['PLAYER'], true, undefined, bottomDepth));
  entity.addComponent(new RenderableComponent(0.1, true, undefined, radius, radius, radius, 'ICEBERG', { bottomDepth }));
  return entity;
}

export function createTrench(
  id: string,
  wx: number,
  wy: number,
  radius: number
): Entity {
  const entity = new Entity(id, 'TRENCH', 'ENVIRONMENT');
  entity.addComponent(new PositionComponent(wx, wy, 200));
  entity.addComponent(new CollisionComponent(radius, 'ENVIRONMENT', [], false));
  entity.addComponent(new RenderableComponent(0.2, true, undefined, radius, radius, radius, 'TRENCH'));
  return entity;
}
