// src/game/renderers/SonarViewRenderer.ts
import type { IRenderLayer, Camera, Entity } from '../../engine';
import { PositionComponent, MovementComponent, RenderableComponent } from '../../engine';
import { SubmarineGameConfig } from '../GameConfig';
import type { SubmarineGameState } from '../SubmarineGameState';
import {
  drawSubmarineSilhouette,
  drawMerchantSilhouette,
  drawDestroyerSilhouette,
  drawRadarArrow,
} from './SilhouetteDrawers';

export class SonarViewRenderer implements IRenderLayer {
  readonly id = 'SonarViewRenderer';
  readonly order = 10;

  render(
    ctx: CanvasRenderingContext2D,
    _camera: Camera,
    state: SubmarineGameState,
    entities: Entity[] = []
  ): void {
    const sonar = state.sonar;
    const sub = state.player;

    const isPeriscope = sub.periscopeMode > 0 && sub.depth <= 15;
    const isSurfaced = sub.depth <= 5;
    const zoom = isPeriscope ? (sub.periscopeMode === 1 ? 1.5 : 2.5) : 1.0;

    ctx.save();

    // Zoom transform around sonar center
    ctx.translate(sonar.cx, sonar.cy);
    ctx.scale(zoom, zoom);
    ctx.translate(-sonar.cx, -sonar.cy);

    // 1. Sonar concentric range rings
    ctx.strokeStyle = SubmarineGameConfig.COLOR_DARK;
    ctx.lineWidth = 1 / zoom;
    for (let i = 1; i <= 4; i++) {
      const ringRadius = Math.max(0, (sonar.radius / 4) * i);
      ctx.beginPath();
      ctx.arc(sonar.cx, sonar.cy, ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Cross lines
    ctx.beginPath();
    ctx.moveTo(sonar.cx, sonar.cy - sonar.radius);
    ctx.lineTo(sonar.cx, sonar.cy + sonar.radius);
    ctx.moveTo(sonar.cx - sonar.radius, sonar.cy);
    ctx.lineTo(sonar.cx + sonar.radius, sonar.cy);
    ctx.stroke();

    // 3. Active Ping & Passive Sweep Cone
    ctx.save();
    ctx.translate(sonar.cx, sonar.cy);
    ctx.rotate(sonar.angle - Math.PI / 2);
    const gradient = ctx.createConicGradient(0, 0, 0);
    gradient.addColorStop(0, "rgba(57, 255, 20, 0.4)");
    gradient.addColorStop(0.1, "rgba(57, 255, 20, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, sonar.radius, 0, Math.PI / 4);
    ctx.fill();

    ctx.strokeStyle = SubmarineGameConfig.COLOR_NEON;
    ctx.lineWidth = 2 / zoom;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sonar.radius, 0);
    ctx.stroke();
    ctx.restore();

    const subRad = (sub.heading - 90) * (Math.PI / 180);
    const normalizedSweep = ((sonar.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

    // 4. Render Environment Obstacles (Reefs, Icebergs, Trenches)
    for (const ent of entities) {
      if (ent.type === 'ROCK' || ent.type === 'ICEBERG') {
        const ePos = ent.getComponent<PositionComponent>('Position')!;
        const eRend = ent.getComponent<RenderableComponent>('Renderable')!;
        const dx = ePos.wx - sub.wx;
        const dy = ePos.wy - sub.wy;
        const dist = Math.hypot(dx, dy);

        if (dist < sonar.radius + eRend.size) {
          const angleToObj = Math.atan2(dy, dx);
          const relativeAngle = angleToObj - subRad - Math.PI / 2;
          const radMap = ((relativeAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

          const renderX = sonar.cx + Math.cos(relativeAngle) * dist;
          const renderY = sonar.cy + Math.sin(relativeAngle) * dist;

          if (ent.type === 'ROCK') {
            const topDepth = eRend.customData?.topDepth ?? 30;
            const isDanger = sub.depth >= topDepth;
            let op = isDanger ? 0.15 : 0.05;
            if (Math.abs(normalizedSweep - radMap) < 0.2 || sonar.activePingMode > 0) op = isDanger ? 0.9 : 0.4;

            ctx.fillStyle = isDanger ? `rgba(200, 100, 0, ${op})` : `rgba(0, 51, 0, ${op})`;
            ctx.strokeStyle = isDanger ? `rgba(255, 100, 20, ${op})` : `rgba(57, 255, 20, ${op})`;
            ctx.lineWidth = 1 / zoom;
            ctx.beginPath();
            ctx.arc(renderX, renderY, Math.max(0, eRend.size), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (ent.type === 'ICEBERG') {
            const bottomDepth = eRend.customData?.bottomDepth ?? 30;
            const isDanger = sub.depth <= bottomDepth;
            let op = isDanger ? 0.2 : 0.05;
            if (Math.abs(normalizedSweep - radMap) < 0.2 || sonar.activePingMode > 0) op = isDanger ? 0.9 : 0.4;

            ctx.fillStyle = isDanger ? `rgba(200, 255, 255, ${op})` : `rgba(0, 100, 100, ${op})`;
            ctx.strokeStyle = `rgba(174, 238, 238, ${op})`;
            ctx.beginPath();
            ctx.arc(renderX, renderY, Math.max(0, eRend.size), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      }
    }

    // 5. Steering course heading indicator line
    if (Math.abs(sub.targetHeading - sub.heading) > 1) {
      const tgtScreenRad = (sub.targetHeading - 90) * (Math.PI / 180) - subRad - Math.PI / 2;
      ctx.strokeStyle = SubmarineGameConfig.COLOR_YELLOW;
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([4 / zoom, 4 / zoom]);
      ctx.beginPath();
      ctx.moveTo(sonar.cx, sonar.cy);
      ctx.lineTo(sonar.cx + Math.cos(tgtScreenRad) * 36, sonar.cy + Math.sin(tgtScreenRad) * 36);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 6. Deck Gun Fire Control Targeting Line & Reticle
    let deckGunTargetRel = 0;
    let lockedDeckTarget: Entity | null = null;
    let lockedTargetDist = 0;

    if (sub.deckGunMode && isSurfaced) {
      let minDist = 450; // Realistic manual optical deck gun range (450m)
      for (const t of entities) {
        if (!t.isDead && (t.type === 'MERCHANT' || t.type === 'DESTROYER' || (t.type === 'ENEMY' && (t.getComponent<PositionComponent>('Position')?.depth || 0) <= 15))) {
          const tPos = t.getComponent<PositionComponent>('Position')!;
          const d = Math.hypot(tPos.wx - sub.wx, tPos.wy - sub.wy);
          if (d < minDist) {
            minDist = d;
            lockedDeckTarget = t;
            lockedTargetDist = d;
          }
        }
      }

      if (lockedDeckTarget) {
        const tPos = lockedDeckTarget.getComponent<PositionComponent>('Position')!;
        const worldAngleToTarget = Math.atan2(tPos.wy - sub.wy, tPos.wx - sub.wx);
        // Relative to submarine heading
        deckGunTargetRel = worldAngleToTarget - subRad;

        const screenAngleToTarget = worldAngleToTarget - subRad - Math.PI / 2;
        const targetRenderDist = Math.min(sonar.radius, lockedTargetDist);
        const lockX = sonar.cx + Math.cos(screenAngleToTarget) * targetRenderDist;
        const lockY = sonar.cy + Math.sin(screenAngleToTarget) * targetRenderDist;

        // Tactical Aiming Line
        ctx.save();
        ctx.strokeStyle = "rgba(255, 215, 0, 0.65)";
        ctx.lineWidth = 1.2 / zoom;
        ctx.setLineDash([4 / zoom, 4 / zoom]);
        ctx.beginPath();
        ctx.moveTo(sonar.cx, sonar.cy);
        ctx.lineTo(lockX, lockY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Targeting Reticle on Locked Target
        ctx.strokeStyle = SubmarineGameConfig.COLOR_YELLOW;
        ctx.lineWidth = 1.5 / zoom;
        const rSize = 10 / zoom;
        ctx.beginPath();
        ctx.arc(lockX, lockY, rSize, 0, Math.PI * 2);
        ctx.moveTo(lockX - rSize - 4, lockY);
        ctx.lineTo(lockX + rSize + 4, lockY);
        ctx.moveTo(lockX, lockY - rSize - 4);
        ctx.lineTo(lockX, lockY + rSize + 4);
        ctx.stroke();

        ctx.fillStyle = SubmarineGameConfig.COLOR_YELLOW;
        ctx.font = `bold ${9 / zoom}px "Courier New"`;
        ctx.fillText(`⊕ 4" GUN LOCK [${Math.floor(lockedTargetDist)}m]`, lockX + rSize + 4, lockY - 4);
        ctx.restore();
      }
    }

    // 7. Draw Player Silhouette in center of sonar (with rotating deck gun barrel)
    drawSubmarineSilhouette(
      ctx,
      sonar.cx,
      sonar.cy,
      -Math.PI / 2,
      25,
      4.4,
      SubmarineGameConfig.COLOR_NEON,
      1.0,
      sub.deckGunMode && isSurfaced,
      deckGunTargetRel
    );

    // 8. Draw Contacts (Ships, Subs, Waypoints, Torpedoes, Shells)
    for (const ent of entities) {
      if (ent.type === 'PLAYER' || ent.type === 'ROCK' || ent.type === 'ICEBERG' || ent.type === 'TRENCH' || ent.isDead) {
        continue;
      }

      const ePos = ent.getComponent<PositionComponent>('Position')!;
      const eMov = ent.getComponent<MovementComponent>('Movement');
      const eRend = ent.getComponent<RenderableComponent>('Renderable');
      const dx = ePos.wx - sub.wx;
      const dy = ePos.wy - sub.wy;
      const dist = Math.hypot(dx, dy);

      const heading = eMov?.heading ?? 0;
      const entRad = (heading - 90) * (Math.PI / 180);
      const screenRad = entRad - subRad - Math.PI / 2;
      const compassBearing = Math.floor(((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360);

      // Visibility conditions
      const isVisiblePeriscope = (isPeriscope || isSurfaced) && ePos.depth <= 18 && dist <= 2500;
      const isPinging = eRend?.customData?.pingTimer !== undefined && eRend.customData.pingTimer > 0;
      const isPingRevealed = (sonar.activePingMode > 0 && dist <= 2200) || isPinging;
      const createsNoise = (eMov?.speed || 0) > 5.0 && dist <= 1800;

      if (eRend && (isVisiblePeriscope || isPingRevealed)) {
        eRend.opacity = 1.0;
      }

      const angleToObj = Math.atan2(dy, dx);
      const relativeAngle = angleToObj - subRad - Math.PI / 2;
      const radMap = ((relativeAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

      // Passive sweep illumination
      if (Math.abs(normalizedSweep - radMap) < 0.15 && eRend) {
        if (createsNoise) eRend.opacity = Math.max(eRend.opacity, 0.9);
        else eRend.opacity = Math.max(eRend.opacity, 0.5);
      }

      const op = eRend?.opacity ?? 0;
      const isDetected = op > 0.05 || isVisiblePeriscope || isPingRevealed || createsNoise;

      if (ent.type === 'DECK_GUN_SHELL') {
        const renderX = sonar.cx + Math.cos(relativeAngle) * dist;
        const renderY = sonar.cy + Math.sin(relativeAngle) * dist;
        const shellRad = eMov ? (eMov.heading - 90) * (Math.PI / 180) - subRad - Math.PI / 2 : 0;
        const tailLen = 18 / zoom;
        const isEnemy = ent.owner === 'ENEMY';

        ctx.save();
        // High-velocity ballistic tracer tail
        ctx.strokeStyle = isEnemy ? "rgba(255, 60, 20, 0.95)" : "rgba(255, 215, 0, 0.85)";
        ctx.lineWidth = (isEnemy ? 2.8 : 1.8) / zoom;
        ctx.beginPath();
        ctx.moveTo(renderX - Math.cos(shellRad) * tailLen, renderY - Math.sin(shellRad) * tailLen);
        ctx.lineTo(renderX, renderY);
        ctx.stroke();

        // Hot projectile core
        ctx.fillStyle = isEnemy ? "#FF3300" : "#FFD700";
        ctx.beginPath();
        ctx.arc(renderX, renderY, (isEnemy ? 3.5 : 2.5) / zoom, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(renderX, renderY, 1.4 / zoom, 0, Math.PI * 2);
        ctx.fill();

        if (isEnemy) {
          ctx.fillStyle = "#FF3300";
          ctx.font = `bold ${9 / zoom}px "Courier New"`;
          ctx.fillText("! SHELL !", renderX + 5 / zoom, renderY - 4 / zoom);
        }
        ctx.restore();
        continue;
      }

      if (dist < sonar.radius) {
        // --- INSIDE RADAR CIRCLE ---
        const renderX = sonar.cx + Math.cos(relativeAngle) * dist;
        const renderY = sonar.cy + Math.sin(relativeAngle) * dist;

        if (ent.type === 'WAYPOINT') {
          ctx.strokeStyle = SubmarineGameConfig.COLOR_ALLY;
          ctx.lineWidth = 1.5 / zoom;
          ctx.setLineDash([3 / zoom, 3 / zoom]);
          ctx.beginPath();
          ctx.arc(renderX, renderY, 15 / zoom, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = SubmarineGameConfig.COLOR_ALLY;
          ctx.font = `bold ${10 / zoom}px "Courier New"`;
          ctx.fillText(`${eRend?.customData?.label || 'NAV'} [${compassBearing}°] R:${Math.floor(dist)}m`, renderX + 18 / zoom, renderY + 4 / zoom);
        } else if (ent.type === 'ALLY') {
          drawSubmarineSilhouette(ctx, renderX, renderY, screenRad, 22, 4.0, SubmarineGameConfig.COLOR_ALLY, 1.0);
          ctx.fillStyle = SubmarineGameConfig.COLOR_ALLY;
          ctx.font = `bold ${10 / zoom}px "Courier New"`;
          ctx.fillText(`${ent.id} [${compassBearing}°] R:${Math.floor(dist)}m D:${Math.floor(ePos.depth)}m`, renderX + 16 / zoom, renderY);
        } else if (ent.type === 'ENEMY' || ent.type === 'MERCHANT' || ent.type === 'DESTROYER') {
          if (isDetected) {
            let color: string = SubmarineGameConfig.COLOR_WARNING;
            if (ent.type === 'MERCHANT') {
              color = SubmarineGameConfig.COLOR_YELLOW;
              drawMerchantSilhouette(ctx, renderX, renderY, screenRad, Math.max(0.4, op));
            } else if (ent.type === 'DESTROYER') {
              drawDestroyerSilhouette(ctx, renderX, renderY, screenRad, Math.max(0.4, op));
            } else {
              drawSubmarineSilhouette(ctx, renderX, renderY, screenRad, 22, 4.0, color, Math.max(0.4, op));
            }

            ctx.fillStyle = color;
            ctx.font = `bold ${10 / zoom}px "Courier New"`;
            ctx.fillText(`${ent.id} [${compassBearing}°] R:${Math.floor(dist)}m D:${Math.floor(ePos.depth)}m`, renderX + 12 / zoom, renderY);

            // Visual for ASDIC ping expanding from destroyer
            if (isPinging) {
              const pingTimer = eRend?.customData?.pingTimer || 0;
              const pingRadius = (80 - pingTimer) * 6;
              ctx.strokeStyle = `rgba(255, 51, 51, ${pingTimer / 80})`;
              ctx.lineWidth = 3 / zoom;
              ctx.beginPath();
              ctx.arc(renderX, renderY, pingRadius / zoom, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        } else if (ent.type === 'TORPEDO') {
          const isEnemy = ent.owner === 'ENEMY';
          const torpColor: string =
            ent.owner === 'ALLY'
              ? SubmarineGameConfig.COLOR_ALLY
              : ent.owner === 'PLAYER'
              ? SubmarineGameConfig.COLOR_NEON
              : SubmarineGameConfig.COLOR_WARNING;
          drawRadarArrow(ctx, renderX, renderY, screenRad, isEnemy ? 12 : 8, torpColor, (isEnemy ? 2.5 : 1.5) / zoom);
          if (isEnemy) {
            ctx.fillStyle = SubmarineGameConfig.COLOR_WARNING;
            ctx.font = `bold ${9 / zoom}px "Courier New"`;
            ctx.fillText(`! TORP [${Math.floor(dist)}m] !`, renderX + 8 / zoom, renderY - 4 / zoom);
          }
        } else if (ent.type === 'DEPTH_CHARGE') {
          ctx.save();
          const pulse = (Math.sin(Date.now() / 100) + 1) / 2;
          ctx.strokeStyle = `rgba(255, 51, 51, ${0.4 + pulse * 0.6})`;
          ctx.lineWidth = 1.5 / zoom;
          ctx.beginPath();
          ctx.arc(renderX, renderY, (6 + pulse * 4) / zoom, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = "#FF3333";
          ctx.beginPath();
          ctx.arc(renderX, renderY, 3.5 / zoom, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#FF7777";
          ctx.font = `bold ${8 / zoom}px "Courier New"`;
          ctx.fillText(`DC (D:${Math.floor(ePos.depth)}m)`, renderX + 8 / zoom, renderY + 3 / zoom);
          ctx.restore();
        }
      } else {
        // --- OUTSIDE RADAR CIRCLE (BEARING & RANGE EDGE POINTERS) ---
        let showEdge = false;
        let edgeColor: string = SubmarineGameConfig.COLOR_WARNING;
        let edgeLabel = ent.id || ent.type;

        if (ent.type === 'WAYPOINT') {
          showEdge = true;
          edgeColor = SubmarineGameConfig.COLOR_ALLY;
          edgeLabel = eRend?.customData?.label || 'NAV POINT';
        } else if (ent.type === 'ALLY') {
          showEdge = true;
          edgeColor = SubmarineGameConfig.COLOR_ALLY;
          edgeLabel = `ALLY ${ent.id}`;
        } else if (ent.type === 'ENEMY' || ent.type === 'MERCHANT' || ent.type === 'DESTROYER') {
          if (ent.type === 'MERCHANT') edgeColor = SubmarineGameConfig.COLOR_YELLOW;
          if (isDetected && dist <= 2500) {
            showEdge = true;
            edgeLabel = `${ent.id || ent.type}`;
          }
        } else if (ent.type === 'TORPEDO' && dist <= 1200) {
          showEdge = true;
          edgeColor =
            ent.owner === 'ALLY'
              ? SubmarineGameConfig.COLOR_ALLY
              : ent.owner === 'PLAYER'
              ? SubmarineGameConfig.COLOR_NEON
              : SubmarineGameConfig.COLOR_WARNING;
          edgeLabel = `TORPEDO`;
        }

        if (showEdge) {
          const edgeRadius = sonar.radius - 12;
          const renderX = sonar.cx + (Math.cos(relativeAngle) * edgeRadius) / zoom;
          const renderY = sonar.cy + (Math.sin(relativeAngle) * edgeRadius) / zoom;

          // Draw outward directional indicator chevron / diamond
          ctx.save();
          ctx.translate(renderX, renderY);
          ctx.rotate(relativeAngle);

          ctx.fillStyle = edgeColor;
          ctx.strokeStyle = edgeColor;
          ctx.lineWidth = 1.2 / zoom;

          ctx.beginPath();
          ctx.moveTo(6 / zoom, 0);
          ctx.lineTo(-3 / zoom, -3.5 / zoom);
          ctx.lineTo(-1 / zoom, 0);
          ctx.lineTo(-3 / zoom, 3.5 / zoom);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Label with ID, Compass Bearing and Distance
          ctx.fillStyle = edgeColor;
          ctx.font = `bold ${9.5 / zoom}px "Courier New"`;
          const textX = renderX + (Math.cos(relativeAngle) > 0 ? 8 : -8) / zoom;
          const textY = renderY + (Math.sin(relativeAngle) > 0 ? 10 : -6) / zoom;
          ctx.textAlign = Math.cos(relativeAngle) > 0 ? "left" : "right";
          ctx.fillText(`${edgeLabel} [${compassBearing}°] R:${Math.floor(dist)}m`, textX, textY);
          ctx.textAlign = "left";
        }
      }
    }

    ctx.restore();
  }
}
