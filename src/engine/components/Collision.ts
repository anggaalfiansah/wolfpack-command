// src/engine/components/Collision.ts
import type { IComponent } from '../types';

export class CollisionComponent implements IComponent {
  readonly type = 'Collision';

  public radius: number;
  public group: string;
  public mask: string[];
  public isSolid: boolean;
  public topDepth?: number;
  public bottomDepth?: number;

  constructor(
    radius: number = 20,
    group: string = 'DEFAULT',
    mask: string[] = ['ALL'],
    isSolid: boolean = true,
    topDepth?: number,
    bottomDepth?: number
  ) {
    this.radius = radius;
    this.group = group;
    this.mask = mask;
    this.isSolid = isSolid;
    this.topDepth = topDepth;
    this.bottomDepth = bottomDepth;
  }
}
