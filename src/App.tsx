import { useEffect, useState, useRef } from 'react';
import { Layout } from './components/Layout';
import { MenuScreen } from './components/MenuScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { GameOverScreen } from './components/GameOverScreen';
import { VictoryScreen } from './components/VictoryScreen';
import { PauseScreen } from './components/PauseScreen';
import { TutorialScreen } from './components/TutorialScreen';
import { gameInstance, type GamePhase } from './game';
import './index.css';

function App() {
  const [gameState, setGameState] = useState<GamePhase>(gameInstance.state.getSnapshot().phase);
  const layoutRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 1. Initialize Game Instance (Loop & Input)
    gameInstance.init();

    // 2. Sync React state with engine state
    const unsubscribe = gameInstance.state.onPhaseChange((newPhase) => {
      setGameState(newPhase as GamePhase);
    });

    // 3. Scaling canvas responsive logic
    const resizeCanvas = () => {
      const container = layoutRef.current;
      if (!container) return;

      const isMobile = window.innerWidth <= 900;
      if (isMobile) {
        container.style.transform = 'none';
        container.style.width = '100vw';
        container.style.height = '100dvh';
      } else {
        const margin = 8;
        const maxWidth = window.innerWidth - margin * 2;
        const maxHeight = window.innerHeight - margin * 2;

        const scale = Math.min(maxWidth / 1200, maxHeight / 675);
        container.style.transform = `scale(${scale})`;
        container.style.transformOrigin = `center center`;
        container.style.width = '';
        container.style.height = '';
      }
    };

    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(resizeCanvas);
      ro.observe(document.body);
    }

    // 4. Hook Render callback to GameLoop
    let radarCtx: CanvasRenderingContext2D | null = null;
    let minimapCtx: CanvasRenderingContext2D | null = null;
    let lastRadarCanvas: HTMLCanvasElement | null = null;
    let lastMinimapCanvas: HTMLCanvasElement | null = null;

    gameInstance.loop.onRender(() => {
      const state = gameInstance.state.getSnapshot();
      const radarCanvas = document.getElementById("radarCanvas") as HTMLCanvasElement | null;
      const minimapCanvas = document.getElementById("minimapCanvas") as HTMLCanvasElement | null;

      if (radarCanvas && radarCanvas !== lastRadarCanvas) {
        lastRadarCanvas = radarCanvas;
        radarCtx = radarCanvas.getContext("2d");
      }
      if (minimapCanvas && minimapCanvas !== lastMinimapCanvas) {
        lastMinimapCanvas = minimapCanvas;
        minimapCtx = minimapCanvas.getContext("2d");
      }

      if (state.phase === "PLAYING" || state.phase === "PAUSED" || state.phase === "GAMEOVER" || state.phase === "VICTORY") {
        if (radarCtx && radarCanvas) {
          radarCtx.clearRect(0, 0, radarCanvas.width, radarCanvas.height);
          gameInstance.sonarPipeline.render(radarCtx, gameInstance.camera, state, gameInstance.ecs.getAllEntities());
          if (state.phase === "PAUSED") {
            radarCtx.fillStyle = "rgba(0, 8, 0, 0.5)";
            radarCtx.fillRect(0, 0, radarCanvas.width, radarCanvas.height);
          }
        }

        if (minimapCtx && minimapCanvas) {
          minimapCtx.clearRect(0, 0, minimapCanvas.width, minimapCanvas.height);
          gameInstance.minimapPipeline.render(minimapCtx, gameInstance.camera, state, gameInstance.ecs.getAllEntities());
          if (state.phase === "PAUSED") {
            minimapCtx.fillStyle = "rgba(0, 8, 0, 0.5)";
            minimapCtx.fillRect(0, 0, minimapCanvas.width, minimapCanvas.height);
          }
        }
      }
    });

    return () => {
      unsubscribe();
      gameInstance.destroy();
      window.removeEventListener("resize", resizeCanvas);
      ro?.disconnect();
    };
  }, []);

  return (
    <Layout ref={layoutRef}>
      {gameState === "MENU" && <MenuScreen />}
      {gameState === "TUTORIAL" && <TutorialScreen />}
      {(gameState === "PLAYING" || gameState === "PAUSED" || gameState === "GAMEOVER" || gameState === "VICTORY") && <GameplayScreen />}
      {gameState === "PAUSED" && <PauseScreen />}
      {gameState === "GAMEOVER" && <GameOverScreen />}
      {gameState === "VICTORY" && <VictoryScreen />}
    </Layout>
  );
}

export default App;
