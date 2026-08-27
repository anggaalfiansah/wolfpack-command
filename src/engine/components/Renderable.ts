// src/engine/components/Renderable.ts
import type { IComponent } from '../types';

export class RenderableComponent implements IComponent {
  readonly type = 'Renderable';

  public opacity: number;
  public visible: boolean;
  public color?: string;
  public size: number;
  public length: number;
  public width: number;
  public renderType?: string;
  public customData?: any;

  constructor(
    opacity: number = 1.0,
    visible: boolean = true,
    color?: string,
    size: number = 10,
    length: number = 25,
    width: number = 4.4,
    renderType?: string,
    customData?: any
  ) {
    this.opacity = opacity;
    this.visible = visible;
    this.color = color;
    this.size = size;
    this.length = length;
    this.width = width;
    this.renderType = renderType;
    this.customData = customData;
  }
}
