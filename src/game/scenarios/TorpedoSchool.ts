// src/game/scenarios/TorpedoSchool.ts
import type { ScenarioDefinition } from './ScenarioTypes';
import { createMerchant } from '../entities/Merchant';
import { createRock, createIceberg } from '../entities/EnvironmentObject';

export const TorpedoSchool: ScenarioDefinition = {
  id: 'torpedo_school',
  name: 'MISSION 4',
  badge: '💣 TORPEDO & WEAPONS SCHOOL',
  title: 'TORPEDO LAUNCH & DECK GUN PRACTICE',
  description: 'Master naval combat doctrine: engage close-range vessels (<=450m) with high-velocity deck gun artillery, and sink distant targets (450m-2500m) using straight torpedoes and spreads.',
  instructions: [
    'Submarine starts surfaced with 4" deck gun manned.',
    'TARGET-NORTH (280m): In range of 4" Deck Gun. Press [T] or click FIRE 4" GUN.',
    'TARGET-EAST (800m): Beyond gun range (>450m). Align bow and press [F] to launch Torpedo.',
    'TARGET-WEST (1200m): Long range. Press [Shift+F] to fire a 3-torpedo fan spread.',
    'Destroy all 3 target vessels to pass the weapons qualification.',
  ],
  setup: (entitySystem, stateManager) => {
    entitySystem.clear();

    // 1. Practice submarine state: Start surfaced with deck gun ready
    const player = stateManager.getState().player;
    player.depth = 0;
    player.targetDepth = 0;
    player.dieselOn = true;
    player.deckGunMode = true;

    // 2. Practice obstacles
    for (let i = 0; i < 20; i++) {
      const wx = (Math.random() - 0.5) * 2400;
      const wy = (Math.random() - 0.5) * 2400;
      if (Math.hypot(wx, wy) < 300) continue;
      entitySystem.addEntity(createRock(`torp_rock_${i}`, wx, wy, 20 + Math.random() * 30, 30 + Math.random() * 80));
    }

    for (let i = 0; i < 10; i++) {
      const wx = (Math.random() - 0.5) * 2400;
      const wy = (Math.random() - 0.5) * 2400;
      if (Math.hypot(wx, wy) < 300) continue;
      entitySystem.addEntity(createIceberg(`torp_ice_${i}`, wx, wy, 25 + Math.random() * 35, 15 + Math.random() * 40));
    }

    // 3. 3 Targets placed strictly by realistic combat doctrine
    // Target 1: 280m North (Deck Gun Range <=450m)
    entitySystem.addEntity(createMerchant('TARGET-NORTH (280m)', 0, -280, 0, 0, 0, -280, false));
    // Target 2: 800m East (Medium Torpedo Range)
    entitySystem.addEntity(createMerchant('TARGET-EAST (800m)', 800, 0, 90, 0, 800, 0, false));
    // Target 3: 1200m West (Long Torpedo Spread Range)
    entitySystem.addEntity(createMerchant('TARGET-WEST (1200m)', -950, -700, 270, 0, -950, -700, true));

    stateManager.addLog('> MISSION 4: WEAPONS QUALIFICATION COMMENCED.');
    stateManager.addLog('> TARGET-NORTH (280m) IN GUN RANGE (MAX 450m). DISTANT CONTACTS REQUIRE TORPEDOES.');
  },
  checkCompletion: (_state, entitySystem) => {
    const targets = entitySystem.getEntitiesByType('MERCHANT');
    const remaining = targets.filter(t => !t.isDead).length;

    if (remaining === 0) {
      return { complete: true, victory: true, message: 'ALL TARGETS SUNK! WEAPONS DRILL PASSED!' };
    }

    return null;
  }
};
