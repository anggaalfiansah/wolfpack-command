// src/engine/components/Position.ts
import type { IComponent } from '../types';

export class PositionComponent implements IComponent {
  readonly type = 'Position';

  public wx: number;
  public wy: number;
  public depth: number;

  constructor(wx: number = 0, wy: number = 0, depth: number = 0) {
    this.wx = wx;
    this.wy = wy;
    this.depth = depth;
  }
}
