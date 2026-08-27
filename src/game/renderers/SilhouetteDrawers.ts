// src/game/renderers/SilhouetteDrawers.ts
import { SubmarineGameConfig } from '../GameConfig';

export function drawSubmarineSilhouette(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  screenRad: number,
  length: number = 25,
  width: number = 4.4,
  color: string = SubmarineGameConfig.COLOR_NEON,
  opacity: number = 1.0,
  deckGunActive: boolean = false,
  deckGunAngleRel: number = 0
): void {
  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(screenRad);
  ctx.globalAlpha = opacity;

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.2;

  const hLen = length / 2;
  const hWd = width / 2;

  // Stern fins
  ctx.beginPath();
  ctx.moveTo(-hLen * 0.6, -hWd);
  ctx.lineTo(-hLen * 0.88, -hWd - 2.2);
  ctx.lineTo(-hLen * 0.96, -hWd - 2.2);
  ctx.lineTo(-hLen * 0.82, -hWd);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-hLen * 0.6, hWd);
  ctx.lineTo(-hLen * 0.88, hWd + 2.2);
  ctx.lineTo(-hLen * 0.96, hWd + 2.2);
  ctx.lineTo(-hLen * 0.82, hWd);
  ctx.closePath();
  ctx.fill();

  // Hull body
  ctx.beginPath();
  ctx.arc(hLen - hWd, 0, hWd, -Math.PI / 2, Math.PI / 2, false);
  ctx.lineTo(-(hLen - hWd * 0.8), hWd * 0.8);
  ctx.arc(-(hLen - hWd * 0.8), 0, hWd * 0.8, Math.PI / 2, -Math.PI / 2, false);
  ctx.closePath();
  ctx.fill();

  // Conning tower (Bridge)
  ctx.fillStyle = "#001100";
  ctx.fillRect(-2.0, -1.0, 5.5, 2.0);
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(-2.0, -1.0, 5.5, 2.0);

  // Deck Gun Mount (Foredeck at hLen * 0.4)
  const gunMountX = hLen * 0.38;
  ctx.save();
  ctx.translate(gunMountX, 0);

  // Gun turret base
  ctx.fillStyle = deckGunActive ? SubmarineGameConfig.COLOR_YELLOW : color;
  ctx.beginPath();
  ctx.arc(0, 0, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // 4-inch Gun barrel
  ctx.rotate(deckGunAngleRel);
  ctx.strokeStyle = deckGunActive ? SubmarineGameConfig.COLOR_YELLOW : color;
  ctx.lineWidth = deckGunActive ? 1.6 : 1.1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(4.5, 0);
  ctx.stroke();

  if (deckGunActive) {
    // Muzzle tip highlight
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(4.5, 0, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Bow indicator
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(hLen, 0);
  ctx.lineTo(hLen + 4, 0);
  ctx.stroke();

  ctx.restore();
  ctx.globalAlpha = 1.0;
}

export function drawMerchantSilhouette(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  screenRad: number,
  opacity: number = 1.0
): void {
  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(screenRad);
  ctx.globalAlpha = opacity;

  ctx.strokeStyle = SubmarineGameConfig.COLOR_YELLOW;
  ctx.fillStyle = SubmarineGameConfig.COLOR_YELLOW;
  ctx.lineWidth = 1.2;

  const length = 35;
  const width = 8;
  const hLen = length / 2;
  const hWd = width / 2;

  // Hull
  ctx.beginPath();
  ctx.moveTo(hLen, 0);
  ctx.lineTo(hLen - 4, hWd);
  ctx.lineTo(-hLen, hWd);
  ctx.lineTo(-hLen, -hWd);
  ctx.lineTo(hLen - 4, -hWd);
  ctx.closePath();
  ctx.stroke();

  // Superstructure
  ctx.fillRect(-hLen * 0.5, -hWd + 1, 10, width - 2);

  // Cargo holds
  ctx.strokeRect(hLen * 0.2, -hWd + 2, 8, width - 4);

  ctx.restore();
  ctx.globalAlpha = 1.0;
}

export function drawDestroyerSilhouette(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  screenRad: number,
  opacity: number = 1.0
): void {
  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(screenRad);
  ctx.globalAlpha = opacity;

  ctx.strokeStyle = SubmarineGameConfig.COLOR_WARNING;
  ctx.fillStyle = SubmarineGameConfig.COLOR_WARNING;
  ctx.lineWidth = 1.5;

  const length = 40;
  const width = 5;
  const hLen = length / 2;
  const hWd = width / 2;

  // Sharp long hull
  ctx.beginPath();
  ctx.moveTo(hLen + 5, 0);
  ctx.lineTo(hLen - 10, hWd);
  ctx.lineTo(-hLen, hWd - 1);
  ctx.lineTo(-hLen, -hWd + 1);
  ctx.lineTo(hLen - 10, -hWd);
  ctx.closePath();
  ctx.stroke();

  // Bridge / guns
  ctx.fillRect(hLen * 0.1, -hWd + 1, 8, width - 2);
  ctx.beginPath();
  ctx.arc(hLen * 0.6, 0, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1.0;
}

export function drawRadarArrow(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  screenRad: number,
  length: number,
  color: string,
  lineWidth: number = 1.5
): void {
  const tipX = rx + Math.cos(screenRad) * length;
  const tipY = ry + Math.sin(screenRad) * length;

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;

  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  const headLen = Math.max(3, length * 0.35);
  const a1 = screenRad + Math.PI * 0.82;
  const a2 = screenRad - Math.PI * 0.82;

  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX + Math.cos(a1) * headLen, tipY + Math.sin(a1) * headLen);
  ctx.lineTo(tipX + Math.cos(a2) * headLen, tipY + Math.sin(a2) * headLen);
  ctx.closePath();
  ctx.fill();
}

export function drawMapSubSilhouette(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  heading: number,
  length: number = 7,
  width: number = 1.8,
  color: string = SubmarineGameConfig.COLOR_NEON
): void {
  const rad = (heading - 90) * (Math.PI / 180);
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(rad);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.8;
  const hLen = length / 2;
  const hWd = width / 2;
  ctx.beginPath();
  ctx.arc(hLen - hWd, 0, hWd, -Math.PI / 2, Math.PI / 2, false);
  ctx.lineTo(-(hLen - hWd), hWd);
  ctx.arc(-(hLen - hWd), 0, hWd, Math.PI / 2, -Math.PI / 2, false);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hLen, 0);
  ctx.lineTo(hLen + 2, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawMapMerchantSilhouette(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  heading: number,
  length: number = 9,
  width: number = 2.5
): void {
  const rad = (heading - 90) * (Math.PI / 180);
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(rad);
  ctx.fillStyle = SubmarineGameConfig.COLOR_YELLOW;
  ctx.strokeStyle = SubmarineGameConfig.COLOR_YELLOW;
  ctx.lineWidth = 0.8;
  const hLen = length / 2;
  const hWd = width / 2;
  ctx.beginPath();
  ctx.moveTo(hLen, 0);
  ctx.lineTo(hLen - 1.5, hWd);
  ctx.lineTo(-hLen, hWd);
  ctx.lineTo(-hLen, -hWd);
  ctx.lineTo(hLen - 1.5, -hWd);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#0A0800";
  ctx.fillRect(-hLen * 0.5, -hWd + 0.5, 3, width - 1);
  ctx.restore();
}

export function drawMapDestroyerSilhouette(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  heading: number,
  length: number = 10,
  width: number = 1.8
): void {
  const rad = (heading - 90) * (Math.PI / 180);
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(rad);
  ctx.fillStyle = SubmarineGameConfig.COLOR_WARNING;
  ctx.strokeStyle = SubmarineGameConfig.COLOR_WARNING;
  ctx.lineWidth = 0.8;
  const hLen = length / 2;
  const hWd = width / 2;
  ctx.beginPath();
  ctx.moveTo(hLen + 1.5, 0);
  ctx.lineTo(hLen - 2, hWd);
  ctx.lineTo(-hLen, hWd - 0.5);
  ctx.lineTo(-hLen, -hWd + 0.5);
  ctx.lineTo(hLen - 2, -hWd);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#0A0800";
  ctx.fillRect(hLen * 0.1, -hWd + 0.5, 2, width - 1);
  ctx.restore();
}
