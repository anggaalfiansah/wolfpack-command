// src/game/renderers/PeriscopeOverlay.ts
import type { IRenderLayer, Camera } from '../../engine';
import type { SubmarineGameState } from '../SubmarineGameState';

export class PeriscopeOverlay implements IRenderLayer {
  readonly id = 'PeriscopeOverlay';
  readonly order = 80;

  render(ctx: CanvasRenderingContext2D, _camera: Camera, state: SubmarineGameState): void {
    const sub = state.player;
    const sonar = state.sonar;
    const isPeriscope = sub.periscopeMode > 0 && sub.depth <= 15;

    if (!isPeriscope) return;

    ctx.save();
    // Black cutout mask
    ctx.fillStyle = "rgba(10, 8, 0, 0.95)";
    ctx.beginPath();
    ctx.rect(0, 0, 725, 570);
    ctx.arc(sonar.cx, sonar.cy, sonar.radius, 0, Math.PI * 2, true);
    ctx.fill();

    // Crosshairs
    ctx.strokeStyle = "rgba(57, 255, 20, 0.4)";
    ctx.lineWidth = 1;

    // Vertical line
    ctx.beginPath();
    ctx.moveTo(sonar.cx, sonar.cy - sonar.radius);
    ctx.lineTo(sonar.cx, sonar.cy + sonar.radius);
    ctx.stroke();

    // Horizontal line
    ctx.beginPath();
    ctx.moveTo(sonar.cx - sonar.radius, sonar.cy);
    ctx.lineTo(sonar.cx + sonar.radius, sonar.cy);
    ctx.stroke();

    // Range ticks
    for (let i = 1; i <= 10; i++) {
      const d = (sonar.radius / 10) * i;
      ctx.beginPath();
      ctx.moveTo(sonar.cx - 5, sonar.cy - d);
      ctx.lineTo(sonar.cx + 5, sonar.cy - d);
      ctx.moveTo(sonar.cx - 5, sonar.cy + d);
      ctx.lineTo(sonar.cx + 5, sonar.cy + d);
      ctx.moveTo(sonar.cx - d, sonar.cy - 5);
      ctx.lineTo(sonar.cx - d, sonar.cy + 5);
      ctx.moveTo(sonar.cx + d, sonar.cy - 5);
      ctx.lineTo(sonar.cx + d, sonar.cy + 5);
      ctx.stroke();
    }
    ctx.restore();
  }
}
