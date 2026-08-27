// src/game/scenarios/NavigationDrill.ts
import type { ScenarioDefinition } from './ScenarioTypes';
import { createWaypointMarker } from '../entities/WaypointMarker';
import { PositionComponent } from '../../engine';

export const NavigationDrill: ScenarioDefinition = {
  id: 'navigation_drill',
  name: 'MISSION 1',
  badge: '🧭 NAVIGATION DRILL',
  title: 'BASIC HELM & BALLAST NAVIGATION',
  description: 'Learn submarine movement, steering, engine telegraph, depth control, and surface/diesel mechanics in clear waters.',
  instructions: [
    'Use [A]/[D] to adjust rudder heading.',
    'Use [E]/[Q] to change engine speed presets.',
    'Use [W]/[S] to flood/blow ballast tanks to change depth.',
    'Navigate across sectors to reach NAV ALPHA, BRAVO, and CHARLIE.',
  ],
  setup: (entitySystem, stateManager) => {
    entitySystem.clear();
    // Spread waypoints across different sectors of the 6000m map theater
    entitySystem.addEntity(createWaypointMarker('waypoint_1', 1200, -1000, 100, 'NAV ALPHA (X:1200, Y:-1000)'));
    entitySystem.addEntity(createWaypointMarker('waypoint_2', -1500, 1200, 100, 'NAV BRAVO (X:-1500, Y:1200)'));
    entitySystem.addEntity(createWaypointMarker('waypoint_3', 1400, 1600, 100, 'NAV CHARLIE (X:1400, Y:1600)'));

    stateManager.addLog('> MISSION 1: NAVIGATION DRILL COMMENCED.');
    stateManager.addLog('> PROCEED TO FIRST WAYPOINT (NAV ALPHA).');
  },
  checkCompletion: (state, entitySystem) => {
    const player = state.player;
    const waypoints = entitySystem.getEntitiesByType('WAYPOINT');

    if (waypoints.length === 0) {
      return { complete: true, victory: true, message: 'DRILL COMPLETED! ALL WAYPOINTS REACHED.' };
    }

    for (const wp of waypoints) {
      const pos = wp.getComponent<PositionComponent>('Position')!;
      if (Math.hypot(player.wx - pos.wx, player.wy - pos.wy) < 100) {
        wp.isDead = true;
        state.stats.waypointsReached++;
        const remaining = waypoints.length - 1;
        if (remaining > 0) {
          return { complete: false, victory: false, message: `WAYPOINT REACHED! ${remaining} REMAINING.` };
        }
      }
    }

    return null;
  }
};
