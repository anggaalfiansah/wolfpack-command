// src/game/scenarios/ObstacleCourse.ts
import type { ScenarioDefinition } from './ScenarioTypes';
import { createRock, createIceberg, createTrench } from '../entities/EnvironmentObject';
import { createWaypointMarker } from '../entities/WaypointMarker';
import { PositionComponent } from '../../engine';

export const ObstacleCourse: ScenarioDefinition = {
  id: 'obstacle_course',
  name: 'MISSION 2',
  badge: '🧊 OBSTACLE COURSE',
  title: 'HAZARDOUS WATERS & COLLISION AVOIDANCE',
  description: 'Navigate across a sprawling archipelago of undersea reefs, trenches, and icebergs. Dive below icebergs and rise above deep reefs to reach the extraction point.',
  instructions: [
    'Reefs (orange on sonar) are deep hazards. Rise above their top depth.',
    'Icebergs (cyan on sonar) are shallow hazards. Dive below their keel.',
    'Navigate across the hazard theater to NAV EXTRACTION at X:2000, Y:1800.',
  ],
  setup: (entitySystem, stateManager) => {
    entitySystem.clear();

    // 1. Sprawling Reefs / Rocks across the operational theater
    for (let i = 0; i < 70; i++) {
      const wx = (Math.random() - 0.3) * 3600;
      const wy = (Math.random() - 0.3) * 3600;
      // Keep clear of immediate player spawn at (0,0)
      if (Math.hypot(wx, wy) < 300) continue;

      const radius = 25 + Math.random() * 55;
      const topDepth = 25 + Math.random() * 120;
      entitySystem.addEntity(createRock(`course_rock_${i}`, wx, wy, radius, topDepth));
    }

    // 2. Sprawling Icebergs
    for (let i = 0; i < 40; i++) {
      const wx = (Math.random() - 0.3) * 3600;
      const wy = (Math.random() - 0.3) * 3600;
      if (Math.hypot(wx, wy) < 300) continue;

      const radius = 30 + Math.random() * 60;
      const bottomDepth = 15 + Math.random() * 50;
      entitySystem.addEntity(createIceberg(`course_ice_${i}`, wx, wy, radius, bottomDepth));
    }

    // 3. Undersea Trenches
    for (let i = 0; i < 8; i++) {
      const wx = (Math.random() - 0.3) * 3600;
      const wy = (Math.random() - 0.3) * 3600;
      const radius = 180 + Math.random() * 150;
      entitySystem.addEntity(createTrench(`course_trench_${i}`, wx, wy, radius));
    }

    // Extraction Point across the hazard field
    entitySystem.addEntity(createWaypointMarker('extract_point', 2000, 1800, 120, 'EXTRACTION ZONE'));

    stateManager.addLog('> MISSION 2: HAZARDOUS REEF & ICEBERG THEATER.');
    stateManager.addLog('> NAVIGATE CAREFULLY TO EXTRACTION POINT (X:2000, Y:1800).');
  },
  checkCompletion: (state, entitySystem) => {
    const player = state.player;
    const waypoints = entitySystem.getEntitiesByType('WAYPOINT');

    if (waypoints.length === 0) {
      return { complete: true, victory: true, message: 'OBSTACLE COURSE CLEARED SAFELY!' };
    }

    for (const wp of waypoints) {
      const pos = wp.getComponent<PositionComponent>('Position')!;
      if (Math.hypot(player.wx - pos.wx, player.wy - pos.wy) < 120) {
        wp.isDead = true;
        return { complete: true, victory: true, message: 'EXTRACTION ZONE REACHED! MISSION 2 SUCCESS!' };
      }
    }

    return null;
  }
};
