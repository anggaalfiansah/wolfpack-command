// src/game/renderers/DamageFlashRenderer.ts
import type { IRenderLayer, Camera } from '../../engine';
import type { SubmarineGameState } from '../SubmarineGameState';

export class DamageFlashRenderer implements IRenderLayer {
  readonly id = 'DamageFlashRenderer';
  readonly order = 100;

  render(ctx: CanvasRenderingContext2D, _camera: Camera, state: SubmarineGameState): void {
    if (state.damageFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 0, 0, ${state.damageFlash})`;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
    }
  }
}
