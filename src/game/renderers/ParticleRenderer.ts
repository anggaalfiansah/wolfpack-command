// src/game/renderers/ParticleRenderer.ts
import type { IRenderLayer, Camera } from '../../engine';
import type { SubmarineGameState } from '../SubmarineGameState';

export class ParticleRenderer implements IRenderLayer {
  readonly id = 'ParticleRenderer';
  readonly order = 70;

  render(ctx: CanvasRenderingContext2D, _camera: Camera, state: SubmarineGameState): void {
    const sub = state.player;
    const sonar = state.sonar;
    const subRad = (sub.heading - 90) * (Math.PI / 180);

    state.particles.forEach((p) => {
      const dx = p.wx - sub.wx;
      const dy = p.wy - sub.wy;
      const dist = Math.hypot(dx, dy);

      if (dist < sonar.radius + (p.isPingWave ? p.maxRadius || 180 : 0)) {
        const angleToObj = Math.atan2(dy, dx);
        const relativeAngle = angleToObj - subRad - Math.PI / 2;

        const renderX = sonar.cx + Math.cos(relativeAngle) * dist;
        const renderY = sonar.cy + Math.sin(relativeAngle) * dist;

        ctx.globalAlpha = p.life / p.maxLife;

        if (p.isPingWave) {
          const currentRadius = Math.max(0, (1 - p.life / p.maxLife) * (p.maxRadius || 180));
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(renderX, renderY, currentRadius, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(renderX, renderY, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = 1.0;
      }
    });
  }
}
