// src/game/renderers/MinimapRenderer.ts
import type { IRenderLayer, Camera, Entity } from '../../engine';
import { PositionComponent, MovementComponent, RenderableComponent } from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';
import type { SubmarineGameState } from '../SubmarineGameState';
import {
  drawMapSubSilhouette,
  drawMapMerchantSilhouette,
  drawMapDestroyerSilhouette,
} from './SilhouetteDrawers';

export class MinimapRenderer implements IRenderLayer {
  readonly id = 'MinimapRenderer';
  readonly order = 10;

  render(
    ctx: CanvasRenderingContext2D,
    _camera: Camera,
    state: SubmarineGameState,
    entities: Entity[] = []
  ): void {
    const mx = 0;
    const my = 0;
    const mw = 220;
    const mh = 160;

    ctx.save();
    ctx.beginPath();
    ctx.rect(mx, my, mw, mh);
    ctx.clip();

    ctx.fillStyle = "#001500";
    ctx.fill();

    ctx.fillStyle = SubmarineGameConfig.COLOR_NEON;
    ctx.font = '10px "Courier New"';
    ctx.fillText("WORLD MAP THEATER (6000m x 6000m)", mx + 6, my + 13);

    const scale = Math.min(mw, mh) / SubmarineGameConfig.WORLD_SIZE;
    const mapX = (wx: number) => mx + mw / 2 + wx * scale;
    const mapY = (wy: number) => my + mh / 2 + wy * scale;

    // Draw environment objects
    for (const ent of entities) {
      if (ent.type === 'ROCK' || ent.type === 'ICEBERG' || ent.type === 'TRENCH') {
        const ePos = ent.getComponent<PositionComponent>('Position')!;
        const eRend = ent.getComponent<RenderableComponent>('Renderable')!;
        ctx.fillStyle =
          ent.type === 'ROCK'
            ? 'rgba(0, 150, 0, 0.5)'
            : ent.type === 'ICEBERG'
            ? 'rgba(174, 238, 238, 0.5)'
            : 'rgba(0, 100, 255, 0.2)';
        ctx.beginPath();
        ctx.arc(mapX(ePos.wx), mapY(ePos.wy), Math.max(1, eRend.size * scale), 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.type === 'WAYPOINT') {
        const wPos = ent.getComponent<PositionComponent>('Position')!;
        ctx.strokeStyle = SubmarineGameConfig.COLOR_ALLY;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mapX(wPos.wx), mapY(wPos.wy), 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Draw entities
    for (const ent of entities) {
      if (ent.type === 'PLAYER' || ent.isDead) continue;

      const ePos = ent.getComponent<PositionComponent>('Position')!;
      const eMov = ent.getComponent<MovementComponent>('Movement');
      const eRend = ent.getComponent<RenderableComponent>('Renderable');
      const heading = eMov?.heading ?? 0;
      const op = eRend?.opacity ?? 0;

      if (ent.type === 'ENEMY') {
        if (op > 0.15 || state.sonar.activePingMode > 0) {
          drawMapSubSilhouette(ctx, mapX(ePos.wx), mapY(ePos.wy), heading, 8, 2.0, SubmarineGameConfig.COLOR_WARNING);
        }
      } else if (ent.type === 'ALLY') {
        drawMapSubSilhouette(ctx, mapX(ePos.wx), mapY(ePos.wy), heading, 8, 2.0, SubmarineGameConfig.COLOR_ALLY);
      } else if (ent.type === 'MERCHANT' && op > 0.1) {
        drawMapMerchantSilhouette(ctx, mapX(ePos.wx), mapY(ePos.wy), heading);
      } else if (ent.type === 'DESTROYER' && op > 0.1) {
        drawMapDestroyerSilhouette(ctx, mapX(ePos.wx), mapY(ePos.wy), heading);
      }
    }

    // Draw player
    drawMapSubSilhouette(
      ctx,
      mapX(state.player.wx),
      mapY(state.player.wy),
      state.player.heading,
      9,
      2.2,
      SubmarineGameConfig.COLOR_NEON
    );

    ctx.restore();

    ctx.strokeStyle = SubmarineGameConfig.COLOR_DARK;
    ctx.lineWidth = 1;
    ctx.strokeRect(mx, my, mw, mh);
  }
}
