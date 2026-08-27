// src/components/GameplayScreen.tsx
import { useEffect, useRef, useState } from 'react';
import {
  gameInstance,
  SubmarineGameConfig,
  type SubmarineGameState,
} from '../game';

export const GameplayScreen: React.FC = () => {
  const radarRef = useRef<HTMLCanvasElement>(null);
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<SubmarineGameState>(() => gameInstance.state.getSnapshot());
  const [logs, setLogs] = useState<string[]>(() => [...gameInstance.state.getLogs()]);

  useEffect(() => {
    const unsubscribe = gameInstance.state.subscribe((newState) => {
      setGameState({ ...newState });
      setLogs([...gameInstance.state.getLogs()]);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const sub = gameState.player;
  const config = gameState.settings;
  const classData = sub.classData || SubmarineGameConfig.SUBMARINE_CLASSES.GATO;
  const crewEff = Math.floor(gameInstance.getCrewEfficiency() * 100);

  const formatLog = (log: string, index: number) => {
    let className = "";
    if (log.startsWith("!")) className = "ui-text-danger";
    else if (log.includes("U-47") || log.includes("ALLY")) className = "text-ally";
    return <div key={index} className={className}>{log}</div>;
  };

  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const depthClass =
    sub.depth > (classData.crushDepthDamage || 120)
      ? "ui-text-danger"
      : sub.depth > (classData.crushDepthWarning || 90)
      ? "ui-text-warning"
      : "";
  const hullClass = sub.hull < 30 ? "ui-text-danger" : sub.hull < 60 ? "ui-text-warning" : "";
  const maxBowTubes = sub.maxTubes || classData.bowTubes || 6;
  const loadedCount = sub.loadedTubes !== undefined ? sub.loadedTubes : sub.tubes || 0;
  const totalAmmo = sub.torpedoAmmo !== undefined ? sub.torpedoAmmo : sub.tubes || 0;
  const reserveAmmo = Math.max(0, totalAmmo - loadedCount);
  const halfSalvoCount = Math.max(2, Math.ceil(maxBowTubes / 2));

  const tubeBlocks = Array.from({ length: maxBowTubes }, (_, i) => (i < loadedCount ? "■" : "□")).join("");
  const torpClass =
    loadedCount === 0 && totalAmmo === 0
      ? "ui-text-danger"
      : loadedCount === 0
      ? "ui-text-warning"
      : "";
  const batteryClass = sub.battery < config.maxBattery * 0.2 ? "ui-text-danger" : "";
  const oxygenClass = (sub.oxygen / config.maxOxygen) * 100 < 20 ? "ui-text-danger" : (sub.oxygen / config.maxOxygen) * 100 < 40 ? "ui-text-warning" : "";
  const maxCrew = sub.maxCrew || classData.crew || 15;
  const crewAlive = sub.crewAlive !== undefined ? sub.crewAlive : maxCrew;
  const crewClass = crewAlive <= Math.ceil(maxCrew * 0.3) ? "ui-text-danger" : crewAlive < maxCrew ? "ui-text-warning" : "";

  return (
    <div className="screen-panel gp-screen">
      <div className="gp-top">
        {/* Radar Tactical Scope */}
        <div className="gp-radar-container">
          <div className="radar-nav-pad">
            <button className="radar-overlay-btn" onClick={() => gameInstance.setDepth(-10)}>▲ RISE [W]</button>
            <button className="radar-overlay-btn" onClick={() => gameInstance.setHeading(-15)}>◀ PORT [A]</button>
            <button className="radar-overlay-btn" onClick={() => gameInstance.setHeading(15)}>STBD ▶ [D]</button>
            <button className="radar-overlay-btn" onClick={() => gameInstance.setDepth(10)}>▼ DIVE [S]</button>
          </div>
          <canvas id="radarCanvas" ref={radarRef} width="600" height="600"></canvas>
        </div>

        {/* Right Tactical Console */}
        <div className="gp-right-panel">
          {/* Submarine Telemetry & Hull Status */}
          <div className="gp-stats">
            <div className="ui-title">{`${classData.name} [${classData.country}] (${crewEff}% EFF)`}</div>
            <div>{`COORD   : X:${Math.floor(sub.wx)} Y:${Math.floor(sub.wy)}`}</div>
            <div className={depthClass}>{`DEPTH   : ${Math.floor(sub.depth)}m (TG:${Math.floor(sub.targetDepth)}m)`}</div>
            <div>{`SPEED   : ${Math.floor(sub.speed)}kts (TG:${Math.floor(sub.targetSpeed)})`}</div>
            <div>{`HEADING : ${Math.floor(sub.heading)}° (TG:${Math.floor(sub.targetHeading)}°)`}</div>
            <div className={hullClass}>{`HULL    : ${Math.floor(sub.hull)}% / ${classData.hull}%`}</div>
            <div className={crewClass}>{`CREW    : ${crewAlive} / ${maxCrew} HANDS (${crewEff}% EFF)`}</div>
            <div className={torpClass}>
              {`TORPEDO : [${tubeBlocks}] ${loadedCount}/${maxBowTubes} READY (${reserveAmmo} RES)`}
              {sub.torpedoReloadTimer > 0 ? ` [RELOAD ${(sub.torpedoReloadTimer / 60).toFixed(1)}s]` : ''}
            </div>
            <div className={sub.deckGunTimer > 0 ? "ui-text-warning" : ""}>{`DECK GUN: ${sub.deckGunAmmo} SHELLS ${sub.deckGunTimer > 0 ? `(RELOADING ${(sub.deckGunTimer / 60).toFixed(1)}s)` : sub.deckGunMode ? '(MANNED ≤450m)' : '(SECURED)'}`}</div>
            <div className={batteryClass}>{`BATTERY : ${Math.floor(sub.battery)} kW`}</div>
            <div className={oxygenClass}>{`OXYGEN  : ${Math.floor(sub.oxygen)}L ${sub.oxygen <= 0 ? '(ASPHYXIATION!)' : ''}`}</div>
            <div>{`DIESEL  : ${sub.dieselOn ? "GENERATING (SURFACED)" : "OFF (SUBMERGED)"}`}</div>
          </div>

          <hr className="gp-divider" />

          {/* Minimap Theater & Comms Controls */}
          <div className="gp-minimap-toggles">
            <div className="gp-minimap-container">
              <canvas id="minimapCanvas" ref={minimapRef} width="220" height="160"></canvas>
            </div>
            <div className="gp-toggles">
              <button
                className="btn-tactical ui-btn-long ui-border-yellow"
                onClick={() => gameInstance.cyclePackOrder()}
              >
                {`WOLFPACK [R]: ${sub.allyOrder || "SHADOW"}`}
              </button>
              <button
                className="btn-tactical ui-btn-long"
                onClick={() => {
                  gameInstance.audio.play('click');
                  gameInstance.audio.toggleMute();
                  gameInstance.state.addLog(gameInstance.audio.muted ? "AUDIO MUTED" : "AUDIO ENABLED");
                }}
              >
                {gameInstance.audio.muted ? "AUDIO SFX: OFF" : "AUDIO SFX: ON"}
              </button>
              <button
                className={`btn-tactical ui-btn-long ${sub.dieselOn ? 'btn-active-yellow' : ''}`}
                onClick={() => gameInstance.toggleDiesel()}
              >
                {sub.dieselOn ? "DIESEL GEN: RUNNING" : "DIESEL GEN: STANDBY"}
              </button>
            </div>
          </div>

          {/* Tactical Log History */}
          <div className="gp-logs">
            <div className="log-title">SYSTEM LOG</div>
            <div className="log-container">
              {logs.map((l, i) => formatLog(l, i))}
              <div ref={logEndRef} />
            </div>
          </div>

          <div className="gp-hints">
            HOTKEYS: [WASD] Helm/Depth | [1-5/Space] Telegraph | [Q/E] Step Spd | [F/Shift+F] Torp | [T] 4" Gun | [V] Scope | [P] Ping | [X] Crash Dive | [R] Comms
          </div>
        </div>
      </div>

      {/* Bottom Command Stations (Grid 4 Columns) */}
      <div className="gp-bottom">
        {/* Group 1: Telegraph Speed Controls */}
        <div className="gp-control-station">
          <div className="gp-station-header">⚙️ TELEGRAPH / PROPULSION</div>
          <div className="gp-station-buttons">
            <button
              className={`btn-tactical ${sub.targetSpeed === 0 ? 'btn-active' : ''}`}
              onClick={() => gameInstance.setSpeed(SubmarineGameConfig.SPEED_STOP, "ALL ENGINES STOP (0 KTS)")}
            >
              STOP [1]
            </button>
            <button
              className={`btn-tactical ${sub.targetSpeed === 3 ? 'btn-active' : ''}`}
              onClick={() => gameInstance.setSpeed(SubmarineGameConfig.SPEED_SLOW, "AHEAD SLOW (3 KTS)")}
            >
              SLOW [2]
            </button>
            <button
              className={`btn-tactical ${sub.targetSpeed === 6 ? 'btn-active' : ''}`}
              onClick={() => gameInstance.setSpeed(SubmarineGameConfig.SPEED_HALF, "AHEAD HALF (6 KTS)")}
            >
              HALF [3]
            </button>
            <button
              className={`btn-tactical ${sub.targetSpeed === 12 ? 'btn-active' : ''}`}
              onClick={() => gameInstance.setSpeed(SubmarineGameConfig.SPEED_FULL, "AHEAD FULL (12 KTS)")}
            >
              FULL [4]
            </button>
            <button
              className={`btn-tactical ui-text-warning ${sub.targetSpeed === 18 ? 'btn-active-danger' : ''}`}
              onClick={() => gameInstance.setSpeed(SubmarineGameConfig.SPEED_FLANK, "AHEAD FLANK (18 KTS)")}
            >
              FLANK [5]
            </button>
          </div>
        </div>

        {/* Group 2: Ballast & Depth Control */}
        <div className="gp-control-station">
          <div className="gp-station-header">🌊 BALLAST & DEPTH</div>
          <div className="gp-station-buttons">
            <button
              className={`btn-tactical ${sub.targetDepth === 0 ? 'btn-active' : ''}`}
              onClick={() => gameInstance.surface()}
            >
              SURFACE (0m)
            </button>
            <button
              className={`btn-tactical ${sub.targetDepth === 15 ? 'btn-active' : ''}`}
              onClick={() => gameInstance.setDepth(15, true)}
            >
              PERI DEPTH (15m)
            </button>
            <button
              className={`btn-tactical ui-text-danger ${sub.targetDepth >= 90 ? 'btn-active-danger' : ''}`}
              onClick={() => gameInstance.crashDive()}
            >
              CRASH DIVE [X]
            </button>
            <button
              className="btn-tactical"
              onClick={() => gameInstance.evasiveManeuver()}
            >
              EVASIVE ZIGZAG
            </button>
          </div>
        </div>

        {/* Group 3: Sensors & Reconnaissance */}
        <div className="gp-control-station">
          <div className="gp-station-header">📡 SENSORS & OPTICS</div>
          <div className="gp-station-buttons">
            <button
              className={`btn-tactical ${sub.periscopeMode > 0 ? 'btn-active' : ''}`}
              onClick={() => gameInstance.togglePeriscope()}
            >
              {sub.periscopeMode === 0 ? 'PERISCOPE [V]' : sub.periscopeMode === 1 ? 'PERISCOPE: 1x' : 'PERISCOPE: 3x'}
            </button>
            <button
              className={`btn-tactical ${gameState.sonar.activePingMode > 0 ? 'btn-active-yellow' : ''}`}
              onClick={() => gameInstance.pingSonar()}
            >
              PING SONAR [P]
            </button>
            <button
              className={`btn-tactical ${sub.dieselOn ? 'btn-active-yellow' : ''}`}
              onClick={() => gameInstance.toggleDiesel()}
            >
              {sub.dieselOn ? 'DIESEL: CHARGING' : 'DIESEL: OFF'}
            </button>
          </div>
        </div>

        {/* Group 4: Combat & Weapons Fire Control */}
        <div className="gp-control-station">
          <div className="gp-station-header">⚔️ FIRE CONTROL & WEAPONS</div>
          <div className="gp-station-buttons">
            <button
              className="btn-tactical ui-text-danger ui-border-danger"
              style={{ fontWeight: 'bold', opacity: loadedCount < 1 ? 0.4 : 1 }}
              disabled={loadedCount < 1}
              onClick={() => gameInstance.fireTorpedoSingle()}
            >
              FIRE 1x [F]
            </button>
            <button
              className="btn-tactical ui-text-danger ui-border-danger"
              style={{ opacity: loadedCount < 1 ? 0.4 : 1 }}
              disabled={loadedCount < 1}
              onClick={() => gameInstance.fireTorpedoSpread()}
            >
              {`SPREAD (${Math.min(loadedCount, halfSalvoCount)}x) [Shift+F]`}
            </button>
            <button
              className="btn-tactical ui-text-danger ui-border-danger"
              style={{ fontWeight: 'bold', opacity: loadedCount < 1 ? 0.4 : 1 }}
              disabled={loadedCount < 1}
              onClick={() => gameInstance.fireTorpedoFull()}
            >
              {`FULL SALVO (${loadedCount}x) [Ctrl+F]`}
            </button>
            <button
              className={`btn-tactical ${sub.depth > 5 ? 'ui-border-warning' : 'ui-border-yellow'}`}
              style={{
                color: sub.depth > 5 ? '#FFAA00' : sub.deckGunTimer > 0 ? '#888888' : '#FFD700',
                fontWeight: 'bold',
                background: sub.deckGunTimer > 0 ? 'rgba(40, 40, 40, 0.4)' : sub.deckGunMode ? 'rgba(80, 60, 0, 0.5)' : undefined,
              }}
              onClick={() => gameInstance.fireDeckGun()}
            >
              {sub.depth > 5
                ? `SURFACE TO MAN GUN (${Math.floor(sub.depth)}m)`
                : sub.deckGunTimer > 0
                ? `RELOADING 4" GUN (${(sub.deckGunTimer / 60).toFixed(1)}s)`
                : `FIRE 4" GUN [T] (MAX 450m)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
