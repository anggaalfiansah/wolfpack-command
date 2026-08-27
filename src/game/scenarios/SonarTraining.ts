// src/game/scenarios/SonarTraining.ts
import type { ScenarioDefinition } from './ScenarioTypes';
import { createMerchant } from '../entities/Merchant';
import { createRock, createIceberg, createTrench } from '../entities/EnvironmentObject';
import { RenderableComponent } from '../../engine';

let victoryHoldTimer = 0;
let victoryAnnounced = false;

export const SonarTraining: ScenarioDefinition = {
  id: 'sonar_training',
  name: 'MISSION 3',
  badge: '🔊 SONAR & STEALTH TRAINING',
  title: 'ACOUSTIC DETECTION & ACTIVE PING',
  description: 'Locate 4 elusive merchant contacts widely scattered across an archipelago of reefs, trenches, and icebergs. Use active sonar ping (P) and periscope surveillance (V) to identify all 4 contacts.',
  instructions: [
    'Contacts are scattered across 4 distinct distant sectors.',
    'Press [P] to transmit an active sonar ping (costs 50kW battery) to illuminate contacts.',
    'At depth <= 15m, press [V] to raise periscope and spot surface contacts visually.',
    'Navigate through the reef channels to locate and maintain acoustic lock on all 4 contacts.',
  ],
  setup: (entitySystem, stateManager) => {
    entitySystem.clear();
    victoryHoldTimer = 0;
    victoryAnnounced = false;

    // 1. Scatter obstacles across the theater (reefs, icebergs, trenches)
    for (let i = 0; i < 45; i++) {
      const wx = (Math.random() - 0.5) * 3600;
      const wy = (Math.random() - 0.5) * 3600;
      if (Math.hypot(wx, wy) < 250) continue;
      const radius = 20 + Math.random() * 40;
      const topDepth = 25 + Math.random() * 90;
      entitySystem.addEntity(createRock(`sonar_rock_${i}`, wx, wy, radius, topDepth));
    }

    for (let i = 0; i < 25; i++) {
      const wx = (Math.random() - 0.5) * 3600;
      const wy = (Math.random() - 0.5) * 3600;
      if (Math.hypot(wx, wy) < 250) continue;
      const radius = 25 + Math.random() * 45;
      const bottomDepth = 15 + Math.random() * 40;
      entitySystem.addEntity(createIceberg(`sonar_ice_${i}`, wx, wy, radius, bottomDepth));
    }

    for (let i = 0; i < 6; i++) {
      const wx = (Math.random() - 0.5) * 3600;
      const wy = (Math.random() - 0.5) * 3600;
      const radius = 150 + Math.random() * 100;
      entitySystem.addEntity(createTrench(`sonar_trench_${i}`, wx, wy, radius));
    }

    // 2. 4 Target contacts widely spread in 4 distinct outer sectors
    entitySystem.addEntity(createMerchant('CONTACT-ALPHA', 1600, -1300, 45, 0, 1600, -1300, false));
    entitySystem.addEntity(createMerchant('CONTACT-BRAVO', -1500, -1200, 180, 0, -1500, -1200, true));
    entitySystem.addEntity(createMerchant('CONTACT-CHARLIE', -1300, 1500, 270, 0, -1300, 1500, false));
    entitySystem.addEntity(createMerchant('CONTACT-DELTA', 1400, 1400, 315, 0, 1400, 1400, true));

    stateManager.addLog('> MISSION 3: ACOUSTIC RECONNAISSANCE COMMENCED.');
    stateManager.addLog('> LOCATE ALL 4 SCATTERED CONTACTS USING SONAR (P) OR PERISCOPE (V).');
  },
  checkCompletion: (_state, entitySystem) => {
    const merchants = entitySystem.getEntitiesByType('MERCHANT');
    const revealed = merchants.filter(m => {
      const rend = m.getComponent<RenderableComponent>('Renderable');
      return rend && rend.opacity >= 0.6;
    });

    if (revealed.length >= 4) {
      if (!victoryAnnounced) {
        victoryAnnounced = true;
        victoryHoldTimer = 180; // 3 seconds at 60 FPS
        return { complete: false, victory: false, message: 'ALL 4 CONTACTS IDENTIFIED! MAINTAINING ACOUSTIC LOCK (3s)...' };
      }

      if (victoryHoldTimer > 0) {
        victoryHoldTimer--;
        if (victoryHoldTimer === 120) return { complete: false, victory: false, message: 'CONFIRMING PLOT POSITIONS (2s)...' };
        if (victoryHoldTimer === 60) return { complete: false, victory: false, message: 'RECORDING ACOUSTIC SIGNATURES (1s)...' };
        if (victoryHoldTimer === 0) {
          return { complete: true, victory: true, message: 'ALL 4 CONTACTS CONFIRMED! MISSION 3 SUCCESS!' };
        }
      }
    }

    return null;
  }
};
