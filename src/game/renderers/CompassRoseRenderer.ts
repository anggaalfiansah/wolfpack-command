// src/game/renderers/CompassRoseRenderer.ts
import type { IRenderLayer, Camera } from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';
import type { SubmarineGameState } from '../SubmarineGameState';

export class CompassRoseRenderer implements IRenderLayer {
  readonly id = 'CompassRoseRenderer';
  readonly order = 20;

  render(ctx: CanvasRenderingContext2D, _camera: Camera, state: SubmarineGameState): void {
    const sonar = state.sonar;
    const player = state.player;
    const radius = sonar.radius - 16;
    const directions = [
      { label: "N", worldAngle: -Math.PI / 2 },
      { label: "E", worldAngle: 0 },
      { label: "S", worldAngle: Math.PI / 2 },
      { label: "W", worldAngle: Math.PI },
    ];

    ctx.save();
    ctx.translate(sonar.cx, sonar.cy);
    const subRad = (player.heading - 90) * (Math.PI / 180);

    directions.forEach((dir) => {
      const relAngle = dir.worldAngle - subRad - Math.PI / 2;
      const x = Math.cos(relAngle) * radius;
      const y = Math.sin(relAngle) * radius;

      ctx.fillStyle = dir.label === "N" ? SubmarineGameConfig.COLOR_WARNING : SubmarineGameConfig.COLOR_NEON;
      ctx.font = 'bold 12px "Courier New"';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(dir.label, x, y);
    });

    ctx.restore();
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
}
