// src/components/TutorialScreen.tsx
import { gameInstance, ALL_SCENARIOS } from '../game';

export const TutorialScreen: React.FC = () => {
  const goBack = () => {
    gameInstance.audio.play('click');
    gameInstance.setPhase("MENU");
  };

  const startScenario = (id: string) => {
    gameInstance.audio.play('click');
    gameInstance.startScenario(id);
  };

  return (
    <div className="screen-panel" style={{ overflowY: 'auto', padding: '20px' }}>
      <div style={{ maxWidth: '850px', margin: '0 auto', background: 'rgba(10,8,0,0.88)', border: '1px solid #FFB347', padding: '24px', borderRadius: '8px', boxShadow: '0 0 20px rgba(255, 179, 71, 0.2)' }}>
        <h1 className="title-main" style={{ marginBottom: '16px', color: '#FFB347', textShadow: '0 0 10px #FFB347', textAlign: 'center' }}>
          OPERATIONAL TRAINING MANUAL & MISSIONS
        </h1>

        <div style={{ textAlign: 'left', color: '#FFD700', fontSize: '13px', lineHeight: 1.5, fontFamily: '"Courier New", monospace' }}>
          <p><strong>TRAINING DRILLS:</strong> Select a mission below to practice isolated mechanics or test game systems.</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', margin: '14px 0' }}>
            {ALL_SCENARIOS.map((sc) => (
              <div
                key={sc.id}
                style={{
                  background: 'rgba(0, 30, 0, 0.6)',
                  border: '1px solid #39FF14',
                  padding: '10px',
                  borderRadius: '4px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '6px'
                }}
              >
                <div>
                  <div style={{ color: '#39FF14', fontWeight: 'bold', fontSize: '13px' }}>{sc.badge}</div>
                  <div style={{ color: '#00FFFF', fontSize: '11px', fontWeight: 'bold' }}>{sc.title}</div>
                  <div style={{ color: '#AAA', fontSize: '10px', marginTop: '4px' }}>{sc.description}</div>
                </div>
                <button
                  type="button"
                  className="btn-tactical"
                  style={{ width: '100%', padding: '4px 8px', fontSize: '11px', marginTop: '6px' }}
                  onClick={() => startScenario(sc.id)}
                >
                  START {sc.name} ▶
                </button>
              </div>
            ))}
          </div>

          <hr style={{ border: 0, borderTop: '1px solid #2A1A00', margin: '15px 0' }} />
          <p><strong>NAVIGATION & HELM CONTROLS:</strong></p>
          <ul style={{ marginLeft: '20px', marginBottom: '10px' }}>
            <li><strong style={{ color: '#FFB347' }}>ENGINE SPEED:</strong> Press <strong>[E]</strong> to increase speed, <strong>[Q]</strong> to decrease, <strong>[SPACE]</strong> to stop.</li>
            <li><strong style={{ color: '#FFB347' }}>STEERING:</strong> Press <strong>[A]</strong> / <strong>[D]</strong> or Left/Right arrows to turn rudder.</li>
            <li><strong style={{ color: '#FFB347' }}>BALLAST & DEPTH:</strong> Press <strong>[W]</strong> / <strong>[S]</strong> or Up/Down arrows to flood/blow tanks. Press <strong>[X]</strong> for CRASH DIVE.</li>
            <li><strong style={{ color: '#FFB347' }}>SURFACE VS SUBMERGED:</strong> Diesel runs automatically at depth &lt;= 5m, recharging battery & oxygen.</li>
          </ul>

          <p><strong>COMBAT & SENSORS:</strong></p>
          <ul style={{ marginLeft: '20px' }}>
            <li><strong style={{ color: '#FFB347' }}>ACTIVE SONAR (P):</strong> Ping to reveal contacts. Costs 50kW battery.</li>
            <li><strong style={{ color: '#FFB347' }}>PERISCOPE (V):</strong> Spot surface ships. Requires depth &lt;= 15m.</li>
            <li><strong style={{ color: '#FFB347' }}>TORPEDO (F / Shift+F):</strong> Straight torpedo or 3-torpedo fan spread.</li>
            <li><strong style={{ color: '#FFB347' }}>DECK GUN (T):</strong> Surface fire at close targets (&lt;350m). Must be surfaced (depth &lt;= 5m).</li>
            <li><strong style={{ color: '#FFB347' }}>WOLFPACK (R):</strong> Cycle orders for your allied U-boat (Shadow / Attack / Disengage).</li>
          </ul>
        </div>

        <button
          className="btn-tactical btn-deploy"
          style={{ marginTop: '20px', borderColor: '#FFB347', color: '#FFB347', width: '100%' }}
          onClick={goBack}
        >
          ACKNOWLEDGE (BACK TO MAIN MENU)
        </button>
      </div>
    </div>
  );
};
