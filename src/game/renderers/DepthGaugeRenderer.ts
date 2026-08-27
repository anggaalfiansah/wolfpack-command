// src/game/renderers/DepthGaugeRenderer.ts
import type { IRenderLayer, Camera } from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';
import type { SubmarineGameState } from '../SubmarineGameState';

export class DepthGaugeRenderer implements IRenderLayer {
  readonly id = 'DepthGaugeRenderer';
  readonly order = 90;

  render(ctx: CanvasRenderingContext2D, _camera: Camera, state: SubmarineGameState): void {
    const sub = state.player;
    const classData = sub.classData || SubmarineGameConfig.SUBMARINE_CLASSES.GATO;
    const crushDamage = classData.crushDepthDamage || 120;
    const maxSafeDepth = classData.maxSafeDepth || 150;

    const gx = 20;
    const gy = 60;
    const gw = 14;
    const gh = 470;

    ctx.fillStyle = "#1A0A00";
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = SubmarineGameConfig.COLOR_DARK;
    ctx.strokeRect(gx, gy, gw, gh);

    const crushY = gy + (crushDamage / maxSafeDepth) * gh;
    const crushH = gh - (crushDamage / maxSafeDepth) * gh;

    ctx.fillStyle = "rgba(255, 179, 71, 0.2)";
    ctx.fillRect(gx, crushY, gw, crushH);

    const markerY = Math.min(gy + gh, gy + (sub.depth / maxSafeDepth) * gh);
    ctx.strokeStyle = sub.depth > crushDamage ? SubmarineGameConfig.COLOR_WARNING : SubmarineGameConfig.COLOR_NEON;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx - 4, markerY);
    ctx.lineTo(gx + gw + 4, markerY);
    ctx.stroke();

    const targetY = Math.min(gy + gh, gy + (sub.targetDepth / maxSafeDepth) * gh);
    ctx.strokeStyle = SubmarineGameConfig.COLOR_YELLOW;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(gx - 6, targetY);
    ctx.lineTo(gx + gw + 6, targetY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = sub.depth > crushDamage ? SubmarineGameConfig.COLOR_WARNING : SubmarineGameConfig.COLOR_NEON;
    ctx.font = '10px "Courier New"';
    ctx.fillText(`${Math.floor(sub.depth)}m`, gx + gw + 8, markerY + 3);

    ctx.fillStyle = SubmarineGameConfig.COLOR_YELLOW;
    ctx.font = '9px "Courier New"';
    ctx.fillText(`TG:${Math.floor(sub.targetDepth)}m`, gx + gw + 8, targetY + 3);

    ctx.fillStyle = SubmarineGameConfig.COLOR_NEON;
    ctx.font = '9px "Courier New"';
    ctx.fillText("0m", gx, gy - 5);
    ctx.fillStyle = SubmarineGameConfig.COLOR_WARNING;
    ctx.fillText(`${maxSafeDepth}m`, gx, gy + gh + 12);
  }
}
