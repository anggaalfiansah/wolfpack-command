// src/components/GameOverScreen.tsx
import React, { useEffect, useState } from 'react';
import { gameInstance } from '../game';

export const GameOverScreen: React.FC = () => {
  const [stats, setStats] = useState({ duration: "00:00", torps: 0, tonnage: 0, enemies: 0, merchants: 0, destroyers: 0 });

  useEffect(() => {
    const s = gameInstance.state.getSnapshot();
    const elapsedSecs = Math.floor((Date.now() - (s.stats.startTime || Date.now())) / 1000);
    const mins = Math.floor(elapsedSecs / 60);
    const secs = elapsedSecs % 60;
    const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    setStats({
      duration: timeStr,
      torps: s.stats.torpedoesFired,
      tonnage: Math.floor(s.stats.tonnageSunk || 0),
      enemies: s.stats.enemiesDestroyed,
      merchants: s.stats.merchantsSunk || 0,
      destroyers: s.stats.destroyersSunk || 0,
    });
  }, []);

  const retry = () => {
    gameInstance.audio.play('click');
    const s = gameInstance.state.getSnapshot();
    gameInstance.startScenario(s.activeScenarioId || 'wolfpack_assault');
  };

  const toMenu = () => {
    gameInstance.audio.play('click');
    gameInstance.setPhase("MENU");
  };

  return (
    <div className="modal-overlay">
      <div className="endgame-modal-card card-danger">
        <h1 className="modal-title-danger">☠️ HULL BREACH: SUB DESTROYED</h1>
        <p className="modal-subtitle-danger">ALL COMPARTMENTS FLOODED • PATROL TERMINATED</p>

        <div className="modal-stats-grid">
          <div className="stat-item">
            <span>MISSION DURATION</span>
            <span className="stat-val">{stats.duration}</span>
          </div>
          <div className="stat-item">
            <span>TONNAGE SUNK</span>
            <span className="stat-val">{stats.tonnage} t</span>
          </div>
          <div className="stat-item">
            <span>TORPEDOES LAUNCHED</span>
            <span className="stat-val">{stats.torps}</span>
          </div>
          <div className="stat-item">
            <span>MERCHANTS SUNK</span>
            <span className="stat-val">{stats.merchants}</span>
          </div>
          <div className="stat-item">
            <span>ESCORTS SUNK</span>
            <span className="stat-val">{stats.destroyers}</span>
          </div>
          <div className="stat-item">
            <span>SUBS DESTROYED</span>
            <span className="stat-val">{stats.enemies}</span>
          </div>
        </div>

        <div className="modal-btn-row">
          <button className="btn-tactical btn-deploy" onClick={retry}>RETRY MISSION</button>
          <button className="btn-tactical btn-deploy btn-secondary-danger" onClick={toMenu}>MAIN MENU</button>
        </div>
      </div>
    </div>
  );
};

