// src/game/entities/DeckGunShell.ts
import {
  Entity,
  PositionComponent,
  MovementComponent,
  RenderableComponent,
  CollisionComponent,
} from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';

export function createDeckGunShell(
  id: string,
  wx: number,
  wy: number,
  heading: number,
  range: number = SubmarineGameConfig.WEAPONS.DECK_GUN.range,
  owner: 'PLAYER' | 'ALLY' | 'ENEMY' = 'PLAYER'
): Entity {
  const entity = new Entity(id, 'DECK_GUN_SHELL', owner);

  const targets = owner === 'ENEMY' ? ['PLAYER', 'ALLY'] : ['ENEMY', 'NEUTRAL'];
  const color = owner === 'ENEMY' ? SubmarineGameConfig.COLOR_WARNING : SubmarineGameConfig.COLOR_YELLOW;

  entity.addComponent(new PositionComponent(wx, wy, 0));
  entity.addComponent(
    new MovementComponent(
      heading,
      heading,
      SubmarineGameConfig.WEAPONS.DECK_GUN.speed,
      SubmarineGameConfig.WEAPONS.DECK_GUN.speed,
      0,
      0,
      0,
      1.0
    )
  );
  entity.addComponent(new CollisionComponent(15, 'PROJECTILE', targets));
  entity.addComponent(
    new RenderableComponent(1.0, true, color, 2, 2, 2, 'DECK_GUN_SHELL', {
      distanceToLive: range,
    })
  );

  return entity;
}
