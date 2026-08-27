// src/components/PauseScreen.tsx
import { useState } from 'react';
import { gameInstance } from '../game';

export const PauseScreen: React.FC = () => {
  const [isMuted, setIsMuted] = useState(gameInstance.audio.muted);

  const resume = () => {
    gameInstance.audio.play('click');
    gameInstance.setPhase("PLAYING");
  };

  const toMenu = () => {
    gameInstance.audio.play('click');
    gameInstance.setPhase("MENU");
  };

  const toggleAudio = () => {
    const muted = gameInstance.audio.toggleMute();
    setIsMuted(muted);
  };

  return (
    <div className="screen-panel pause-overlay">
      <div className="pause-card">
        <h1 className="pause-title">⏸ MISSION PAUSED</h1>

        <div className="pause-section">
          <h2 className="pause-section-title">KEYBINDING REFERENCE</h2>
          <div className="keybind-grid">
            <div className="keybind-row"><span className="keybind-key">W / S</span><span>Dive / Rise</span></div>
            <div className="keybind-row"><span className="keybind-key">A / D</span><span>Turn Port / Starboard</span></div>
            <div className="keybind-row"><span className="keybind-key">Q / E</span><span>Decrease / Increase Speed</span></div>
            <div className="keybind-row"><span className="keybind-key">F</span><span>Fire Torpedo</span></div>
            <div className="keybind-row"><span className="keybind-key">SHIFT+F</span><span>Spread Fire (3 Torps)</span></div>
            <div className="keybind-row"><span className="keybind-key">P</span><span>Active Sonar Ping</span></div>
            <div className="keybind-row"><span className="keybind-key">V</span><span>Periscope (&lt;=15m)</span></div>
            <div className="keybind-row"><span className="keybind-key">T</span><span>Toggle Deck Gun (&lt;=5m)</span></div>
            <div className="keybind-row"><span className="keybind-key">R</span><span>Cycle Wolfpack Orders</span></div>
            <div className="keybind-row"><span className="keybind-key">X</span><span>Crash Dive (120m)</span></div>
            <div className="keybind-row"><span className="keybind-key">SPACE</span><span>All Stop</span></div>
            <div className="keybind-row"><span className="keybind-key">ESC</span><span>Pause / Resume</span></div>
          </div>
        </div>

        <div className="pause-section">
          <h2 className="pause-section-title">AUDIO</h2>
          <button className="btn-tactical" style={{ width: '100%' }} onClick={toggleAudio}>
            {isMuted ? "AUDIO: OFF" : "AUDIO: ON"}
          </button>
        </div>

        <div style={{ display: 'flex', gap: '15px', width: '100%', marginTop: '16px' }}>
          <button className="btn-tactical btn-deploy" style={{ flex: 1 }} onClick={resume}>RESUME MISSION</button>
          <button className="btn-tactical btn-deploy" style={{ flex: 1, background: '#221100', borderColor: '#FF9900', color: '#FF9900' }} onClick={toMenu}>MAIN MENU</button>
        </div>
      </div>
    </div>
  );
};
