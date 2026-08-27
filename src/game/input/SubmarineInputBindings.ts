// src/game/input/SubmarineInputBindings.ts
import type { ActionBinding } from '../../engine';

export const SubmarineInputBindings: ActionBinding[] = [
  // Discrete Key Actions
  { action: 'pause', keys: ['Escape'] },
  { action: 'fire_torpedo_full', keys: ['Ctrl+F', 'Control+F', 'Alt+F'] },
  { action: 'fire_torpedo_spread', keys: ['Shift+F'] },
  { action: 'fire_torpedo_single', keys: ['F'] },
  { action: 'fire_torpedo', keys: ['F'] },
  { action: 'toggle_deck_gun', keys: ['T'] },
  { action: 'ping_sonar', keys: ['P'] },
  { action: 'cycle_pack_order', keys: ['R'] },
  { action: 'toggle_periscope', keys: ['V'] },
  { action: 'crash_dive', keys: ['X'] },

  // Telegraph Speed Steps (Discrete)
  { action: 'all_stop', keys: [' ', '1'] },
  { action: 'speed_slow', keys: ['2'] },
  { action: 'speed_half', keys: ['3'] },
  { action: 'speed_full', keys: ['4'] },
  { action: 'speed_flank', keys: ['5'] },
  { action: 'speed_step_up', keys: ['E'] },
  { action: 'speed_step_down', keys: ['Q'] },

  // Continuous Navigation & Depth
  { action: 'turn_port', keys: ['A', 'ArrowLeft'] },
  { action: 'turn_starboard', keys: ['D', 'ArrowRight'] },
  { action: 'rise', keys: ['W', 'ArrowUp'] },
  { action: 'dive', keys: ['S', 'ArrowDown'] },
];
