// src/components/MenuScreen.tsx
import { useState } from 'react';
import {
  gameInstance,
  SubmarineGameConfig,
  ALL_SCENARIOS,
} from '../game';

export const MenuScreen: React.FC = () => {
  const currentSettings = gameInstance.state.getSnapshot().settings;
  const [subClass, setSubClass] = useState<string>(currentSettings.subClass || 'GATO');
  const [crew, setCrew] = useState<number>(currentSettings.crew || 15);
  const [maxBattery, setMaxBattery] = useState<number>(currentSettings.maxBattery || 2000);
  const [maxOxygen, setMaxOxygen] = useState<number>(currentSettings.maxOxygen || 8000);
  const [difficulty, setDifficulty] = useState<string>(currentSettings.difficulty || 'EASY');
  const [allyEnabled, setAllyEnabled] = useState<boolean>(currentSettings.allyEnabled ?? true);
  const [selectedScenarioIdx, setSelectedScenarioIdx] = useState<number>(0);

  const safePlayClick = () => {
    try {
      gameInstance.audio.play('click');
    } catch {
      // Ignore audio errors
    }
  };

  const classData =
    SubmarineGameConfig.SUBMARINE_CLASSES[subClass as keyof typeof SubmarineGameConfig.SUBMARINE_CLASSES] ||
    SubmarineGameConfig.SUBMARINE_CLASSES.GATO;
  const baseCrew = classData.crew || 15;
  const crewEff = Math.floor(Math.min(2.5, Math.max(0.33, crew / baseCrew)) * 100);

  const currentScenario = ALL_SCENARIOS[selectedScenarioIdx];

  const cycleClass = (step: number) => {
    safePlayClick();
    const keys = Object.keys(SubmarineGameConfig.SUBMARINE_CLASSES);
    const curIdx = keys.indexOf(subClass);
    const newIdx = (curIdx + step + keys.length) % keys.length;
    const newClassId = keys[newIdx];
    const newClassData = SubmarineGameConfig.SUBMARINE_CLASSES[newClassId as keyof typeof SubmarineGameConfig.SUBMARINE_CLASSES];

    setSubClass(newClassId);
    gameInstance.setSubmarineClass(newClassId);

    if (newClassData) {
      setCrew(newClassData.crew);
      setMaxBattery(newClassData.maxBattery);
      setMaxOxygen(newClassData.maxOxygen);
    }
  };

  const cycleScenario = (step: number) => {
    safePlayClick();
    const nextIdx = (selectedScenarioIdx + step + ALL_SCENARIOS.length) % ALL_SCENARIOS.length;
    setSelectedScenarioIdx(nextIdx);
  };

  const adjustCrew = (step: number) => {
    safePlayClick();
    const newVal = Math.min(50, Math.max(5, crew + step));
    setCrew(newVal);
    gameInstance.state.mutate(s => { s.settings.crew = newVal; });
  };

  const adjustBattery = (step: number) => {
    safePlayClick();
    const newVal = Math.min(6000, Math.max(500, maxBattery + step));
    setMaxBattery(newVal);
    gameInstance.state.mutate(s => { s.settings.maxBattery = newVal; });
  };

  const adjustOxygen = (step: number) => {
    safePlayClick();
    const newVal = Math.min(18000, Math.max(2000, maxOxygen + step));
    setMaxOxygen(newVal);
    gameInstance.state.mutate(s => { s.settings.maxOxygen = newVal; });
  };

  const cycleDifficulty = (step: number) => {
    safePlayClick();
    const diffs = ['EASY', 'NORMAL', 'HARD'];
    const curIdx = diffs.indexOf(difficulty);
    const newIdx = (curIdx + step + diffs.length) % diffs.length;
    const newDiff = diffs[newIdx];
    setDifficulty(newDiff);
    gameInstance.state.mutate(s => { s.settings.difficulty = newDiff; });
  };

  const toggleAlly = () => {
    safePlayClick();
    const newVal = !allyEnabled;
    setAllyEnabled(newVal);
    gameInstance.state.mutate(s => { s.settings.allyEnabled = newVal; });
  };

  const startMission = () => {
    safePlayClick();
    gameInstance.state.mutate(s => {
      s.settings.subClass = subClass;
      s.settings.crew = crew;
      s.settings.maxBattery = maxBattery;
      s.settings.maxOxygen = maxOxygen;
      s.settings.difficulty = difficulty;
      s.settings.allyEnabled = allyEnabled;
    });

    gameInstance.startScenario(currentScenario.id);
  };

  return (
    <div className="screen-panel">
      <div style={{ textAlign: 'center' }}>
        <h1 className="title-main">WOLFPACK COMMAND</h1>
        <div className="title-sub">WW2 SUBMARINE TACTICAL SIMULATOR</div>
      </div>

      <div className="setup-card">
        {/* Mission / Scenario Selector */}
        <div className="setting-row">
          <span className="setting-label" style={{ color: '#00FFFF' }}>OPERATIONAL MISSION</span>
          <div className="selector-group">
            <button type="button" className="btn-tactical btn-arrow" onClick={() => cycleScenario(-1)}>&lt;</button>
            <span className="value-display" style={{ cursor: 'pointer', color: '#39FF14' }} onClick={() => cycleScenario(1)}>
              {currentScenario.badge}
            </span>
            <button type="button" className="btn-tactical btn-arrow" onClick={() => cycleScenario(1)}>&gt;</button>
          </div>
        </div>

        <div className="setting-row">
          <span className="setting-label">SUBMARINE CLASS</span>
          <div className="selector-group">
            <button type="button" className="btn-tactical btn-arrow" onClick={() => cycleClass(-1)}>&lt;</button>
            <span className="value-display" style={{ cursor: 'pointer' }} onClick={() => cycleClass(1)}>{`${classData.name} [${classData.country}]`}</span>
            <button type="button" className="btn-tactical btn-arrow" onClick={() => cycleClass(1)}>&gt;</button>
          </div>
        </div>

        <div className="setting-row">
          <span className="setting-label">CREW COUNT</span>
          <div className="selector-group">
            <button type="button" className="btn-tactical btn-arrow" onClick={() => adjustCrew(-1)}>-</button>
            <span className="value-display" style={{ cursor: 'pointer' }} onClick={() => adjustCrew(1)}>{`${crew} (${crewEff}% EFF)`}</span>
            <button type="button" className="btn-tactical btn-arrow" onClick={() => adjustCrew(1)}>+</button>
          </div>
        </div>

        <div className="setting-row">
          <span className="setting-label">BATTERY CAPACITY</span>
          <div className="selector-group">
            <button type="button" className="btn-tactical btn-arrow" onClick={() => adjustBattery(-100)}>-</button>
            <span className="value-display" style={{ cursor: 'pointer' }} onClick={() => adjustBattery(100)}>{`${maxBattery} kW`}</span>
            <button type="button" className="btn-tactical btn-arrow" onClick={() => adjustBattery(100)}>+</button>
          </div>
        </div>

        <div className="setting-row">
          <span className="setting-label">O2 TANK CAPACITY</span>
          <div className="selector-group">
            <button type="button" className="btn-tactical btn-arrow" onClick={() => adjustOxygen(-500)}>-</button>
            <span className="value-display" style={{ cursor: 'pointer' }} onClick={() => adjustOxygen(500)}>{`${maxOxygen} L`}</span>
            <button type="button" className="btn-tactical btn-arrow" onClick={() => adjustOxygen(500)}>+</button>
          </div>
        </div>

        <div className="setting-row">
          <span className="setting-label">DIFFICULTY LEVEL</span>
          <div className="selector-group">
            <button type="button" className="btn-tactical btn-arrow" onClick={() => cycleDifficulty(-1)}>&lt;</button>
            <span className="value-display" style={{ cursor: 'pointer' }} onClick={() => cycleDifficulty(1)}>{difficulty}</span>
            <button type="button" className="btn-tactical btn-arrow" onClick={() => cycleDifficulty(1)}>&gt;</button>
          </div>
        </div>

        <div className="setting-row">
          <span className="setting-label">WOLFPACK SUPPORT</span>
          <div className="selector-group">
            <div className="btn-spacer"></div>
            <div className="value-display" style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn-tactical"
                style={{
                  width: '140px',
                  borderColor: allyEnabled ? '#39FF14' : '#FF9900',
                  color: allyEnabled ? '#39FF14' : '#FF9900',
                }}
                onClick={toggleAlly}
              >
                {allyEnabled ? 'ENABLED' : 'DISABLED'}
              </button>
            </div>
            <div className="btn-spacer"></div>
          </div>
        </div>

        <div className="description-banner">
          {currentScenario.description}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '20px', width: '100%', maxWidth: '950px', margin: '0 auto' }}>
        <button
          type="button"
          className="btn-tactical btn-deploy"
          style={{ flex: 1, background: '#002233', borderColor: '#0088FF', color: '#0088FF' }}
          onClick={() => {
            safePlayClick();
            gameInstance.setPhase('TUTORIAL');
          }}
        >
          OPERATIONAL MANUAL
        </button>
        <button type="button" className="btn-tactical btn-deploy" style={{ flex: 2 }} onClick={startMission}>
          DIVE! DIVE! DIVE! ({currentScenario.name})
        </button>
      </div>
    </div>
  );
};
