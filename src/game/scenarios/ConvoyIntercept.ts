// src/game/scenarios/ConvoyIntercept.ts
import type { ScenarioDefinition } from './ScenarioTypes';
import { createMerchant } from '../entities/Merchant';
import { createAlliedSubmarine } from '../entities/AlliedSubmarine';

export const ConvoyIntercept: ScenarioDefinition = {
  id: 'convoy_intercept',
  name: 'MISSION 5',
  badge: '🚢 CONVOY INTERCEPT',
  title: 'MERCHANT CONVOY RAID WITH WOLFPACK SUPPORT',
  description: 'An unescorted merchant convoy of 4 ships has been sighted. Work together with your allied U-boat (U-47) to sink all merchant ships.',
  instructions: [
    'Press [R] to cycle U-47 pack orders between SHADOW, ATTACK, and DISENGAGE.',
    'Lead the attack and coordinate with U-47 to sink the convoy.',
    'Merchants will zigzag when alerted!',
  ],
  setup: (entitySystem, stateManager) => {
    entitySystem.clear();

    // 1. Ally
    entitySystem.addEntity(createAlliedSubmarine('U-47', 400, 300, 40));

    // 2. Convoy of 4 ships
    const convoyHeading = 45;
    const convoySpeed = 8;
    for (let i = 0; i < 4; i++) {
      const isLarge = i % 2 === 0;
      const offsetDist = i * -200;
      const radH = (convoyHeading - 90) * (Math.PI / 180);
      const mwx = 600 + Math.cos(radH) * offsetDist;
      const mwy = 600 + Math.sin(radH) * offsetDist;

      entitySystem.addEntity(
        createMerchant(`MERCHANT-${i + 1}`, mwx, mwy, convoyHeading, convoySpeed, -1000, -1000, isLarge)
      );
    }

    stateManager.addLog('> MISSION 5: UNESCORTED CONVOY INTERCEPT.');
    stateManager.addLog('> U-47 IS SHADOWING. COMMAND ATTACK WITH [R] KEY.');
  },
  checkCompletion: (_state, entitySystem) => {
    const merchants = entitySystem.getEntitiesByType('MERCHANT');
    const remaining = merchants.filter(m => !m.isDead).length;

    if (remaining === 0) {
      return { complete: true, victory: true, message: 'ENTIRE CONVOY DESTROYED! PATROL SUCCESSFUL!' };
    }

    return null;
  }
};
