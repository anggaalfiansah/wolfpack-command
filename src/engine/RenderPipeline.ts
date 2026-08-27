// src/engine/RenderPipeline.ts
import type { IRenderLayer } from './types';
import type { Camera } from './Camera';
import type { Entity } from './EntitySystem';

export class RenderPipeline {
  private layers: IRenderLayer[] = [];

  addLayer(layer: IRenderLayer): void {
    this.layers.push(layer);
    this.sortLayers();
  }

  removeLayer(layerId: string): void {
    this.layers = this.layers.filter(l => l.id !== layerId);
  }

  getLayer(layerId: string): IRenderLayer | undefined {
    return this.layers.find(l => l.id === layerId);
  }

  private sortLayers(): void {
    this.layers.sort((a, b) => a.order - b.order);
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera, state: any, entities?: Entity[]): void {
    for (const layer of this.layers) {
      try {
        layer.render(ctx, camera, state, entities);
      } catch (err) {
        console.error(`[RenderPipeline] Error in layer "${layer.id}":`, err);
      }
    }
  }

  clear(): void {
    this.layers = [];
  }
}
