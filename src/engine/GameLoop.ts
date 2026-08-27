// src/engine/GameLoop.ts

export type UpdateCallback = (dt: number, totalTime: number) => void;
export type RenderCallback = (interpolation: number) => void;

export class GameLoop {
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private rafId: number | null = null;
  private lastTime: number = 0;
  private accumulator: number = 0;
  private totalTime: number = 0;
  private readonly targetDt: number = 1 / 60; // 60 updates per second fixed timestep

  private updateFn: UpdateCallback | null = null;
  private renderFn: RenderCallback | null = null;

  onUpdate(fn: UpdateCallback): void {
    this.updateFn = fn;
  }

  onRender(fn: RenderCallback): void {
    this.renderFn = fn;
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.isPaused = false;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.loop(this.lastTime);
  }

  stop(): void {
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  pause(): void {
    this.isPaused = true;
  }

  resume(): void {
    if (this.isPaused) {
      this.isPaused = false;
      this.lastTime = performance.now();
    }
  }

  private loop = (currentTime: number): void => {
    if (!this.isRunning) return;

    let frameTime = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;

    // Prevent spiral of death on lag / tab switch (max 0.25s frame time)
    if (frameTime > 0.25) {
      frameTime = 0.25;
    }

    if (!this.isPaused) {
      this.accumulator += frameTime;
      this.totalTime += frameTime;

      while (this.accumulator >= this.targetDt) {
        if (this.updateFn) {
          this.updateFn(this.targetDt, this.totalTime);
        }
        this.accumulator -= this.targetDt;
      }
    }

    if (this.renderFn) {
      const interpolation = this.accumulator / this.targetDt;
      this.renderFn(interpolation);
    }

    this.rafId = requestAnimationFrame(this.loop);
  };
}
