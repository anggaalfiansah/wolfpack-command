// src/components/VictoryScreen.tsx
import React, { useEffect, useState } from 'react';
import { gameInstance } from '../game';

export const VictoryScreen: React.FC = () => {
  const [stats, setStats] = useState({ duration: "00:00", hull: 100, torps: 0, tonnage: 0, enemies: 0, merchants: 0, destroyers: 0, hitRate: 0 });

  useEffect(() => {
    const s = gameInstance.state.getSnapshot();
    const elapsedSecs = Math.floor((Date.now() - (s.stats.startTime || Date.now())) / 1000);
    const mins = Math.floor(elapsedSecs / 60);
    const secs = elapsedSecs % 60;
    const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    let hitRate = 0;
    if (s.stats.torpedoesFired > 0) {
      hitRate = Math.floor(((s.stats.torpedoHits || 0) / s.stats.torpedoesFired) * 100);
    }

    setStats({
      duration: timeStr,
      hull: Math.max(0, Math.floor(s.player.hull)),
      torps: s.stats.torpedoesFired,
      tonnage: Math.floor(s.stats.tonnageSunk || 0),
      enemies: s.stats.enemiesDestroyed,
      merchants: s.stats.merchantsSunk || 0,
      destroyers: s.stats.destroyersSunk || 0,
      hitRate,
    });
  }, []);

  const replay = () => {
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
      <div className="endgame-modal-card card-victory">
        <h1 className="modal-title-victory">🏆 PATROL SUCCESSFUL!</h1>
        <p className="modal-subtitle-victory">OBJECTIVES ACCOMPLISHED & TONNAGE SECURED</p>

        <div className="modal-stats-grid">
          <div className="stat-item">
            <span>MISSION TIME</span>
            <span className="stat-val">{stats.duration}</span>
          </div>
          <div className="stat-item">
            <span>FINAL HULL HEALTH</span>
            <span className="stat-val">{stats.hull}%</span>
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
            <span>TORPEDO HIT RATE</span>
            <span className="stat-val">{stats.hitRate}%</span>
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
          <button className="btn-tactical btn-deploy" onClick={replay}>REPLAY MISSION</button>
          <button className="btn-tactical btn-deploy btn-secondary-victory" onClick={toMenu}>MAIN MENU</button>
        </div>
      </div>
    </div>
  );
};

