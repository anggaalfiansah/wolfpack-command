// src/game/entities/WaypointMarker.ts
import {
  Entity,
  PositionComponent,
  RenderableComponent,
  CollisionComponent,
} from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';

export function createWaypointMarker(
  id: string,
  wx: number,
  wy: number,
  radius: number = 60,
  label: string = 'NAV POINT'
): Entity {
  const entity = new Entity(id, 'WAYPOINT', 'NEUTRAL');
  entity.addComponent(new PositionComponent(wx, wy, 0));
  entity.addComponent(new CollisionComponent(radius, 'NEUTRAL', ['PLAYER'], false));
  entity.addComponent(
    new RenderableComponent(1.0, true, SubmarineGameConfig.COLOR_ALLY, radius, radius, radius, 'WAYPOINT', { label })
  );
  return entity;
}
