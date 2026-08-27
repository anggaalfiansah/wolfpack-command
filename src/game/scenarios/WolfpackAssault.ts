// src/game/scenarios/WolfpackAssault.ts
import type { ScenarioDefinition } from './ScenarioTypes';
import { SubmarineWorldRules } from '../world/SubmarineWorldRules';

export const WolfpackAssault: ScenarioDefinition = {
  id: 'wolfpack_assault',
  name: 'MISSION 6',
  badge: '⚔️ WOLFPACK ASSAULT',
  title: 'FULL THEATER COMBAT PATROL',
  description: 'Full naval engagement in the Atlantic Theater. Convoy protected by aggressive Destroyer escorts with ASDIC sonar and depth charges, plus roving enemy U-boats.',
  instructions: [
    'Sink merchants to secure war tonnage.',
    'Beware of Destroyer escorts — they will ping and drop depth charges when close!',
    'Enemy submarines roam at depth and can fire torpedoes.',
    'Use periscope, silent running, crash dives, and wolfpack cooperation to survive and conquer.',
  ],
  setup: (entitySystem, stateManager) => {
    const rules = new SubmarineWorldRules();
    rules.generateDefaultWorld(stateManager.getSnapshot().settings, entitySystem);

    stateManager.addLog('> MISSION 6: ATLANTIC THEATER WAR PATROL.');
    stateManager.addLog('> CONVOY ESCORTS & ENEMY PATROLS ACTIVE. GOOD HUNTING, CAPTAIN.');
  },
  checkCompletion: (state, entitySystem) => {
    const merchants = entitySystem.getEntitiesByType('MERCHANT').filter(e => !e.isDead);
    const combatants = entitySystem.getEntitiesWith(['Health']).filter(e => !e.isDead && (e.type === 'ENEMY' || e.type === 'DESTROYER'));
    const merchantsSunk = state.stats.merchantsSunk;
    const initialMerchants = 5;

    if (merchants.length === 0 && merchantsSunk > 0) {
      return { complete: true, victory: true, message: 'VICTORY! ENTIRE CONVOY DESTROYED!' };
    } else if (combatants.length === 0 && merchantsSunk >= initialMerchants / 2) {
      return { complete: true, victory: true, message: 'VICTORY! ESCORTS ELIMINATED & TONNAGE SECURED!' };
    } else if (state.player.hull <= 0) {
      return { complete: true, victory: false, message: 'HULL BREACHED! SUBMARINE DESTROYED.' };
    }

    return null;
  }
};
