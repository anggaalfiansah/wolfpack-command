// src/engine/StateManager.ts

export class StateManager<T extends Record<string, any>> {
  private state: T;
  private listeners: Set<(state: T) => void> = new Set();
  private phaseListeners: Set<(phase: string) => void> = new Set();
  private logs: string[] = [];
  private maxLogs: number = 50;

  constructor(initialState: T) {
    this.state = structuredClone(initialState);
  }

  getSnapshot(): T {
    return this.state;
  }

  getState(): T {
    return this.state;
  }

  mutate(updater: (state: T) => void, notify: boolean = true): void {
    updater(this.state);
    if (notify) {
      this.notify();
    }
  }

  setState(newState: Partial<T>, notify: boolean = true): void {
    Object.assign(this.state, newState);
    if (notify) {
      this.notify();
    }
  }

  resetTo(initialState: T, notify: boolean = true): void {
    this.state = structuredClone(initialState);
    this.logs = [];
    if (notify) {
      this.notify();
    }
  }

  subscribe(listener: (state: T) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  notify(): void {
    const targets = Array.from(this.listeners);
    for (const listener of targets) {
      listener(this.state);
    }
  }

  onPhaseChange(listener: (phase: string) => void): () => void {
    this.phaseListeners.add(listener);
    return () => {
      this.phaseListeners.delete(listener);
    };
  }

  setPhase(phase: string): void {
    if ((this.state as any).phase !== phase) {
      (this.state as any).phase = phase;
      const targets = Array.from(this.phaseListeners);
      for (const listener of targets) {
        listener(phase);
      }
      this.notify();
    }
  }

  addLog(msg: string, isWarning = false): void {
    const cleanMsg = msg.startsWith("> ") ? msg.substring(2) : msg.startsWith("! ") ? msg.substring(2) : msg;
    const formatted = (isWarning ? "! " : "> ") + cleanMsg;
    this.logs.push(formatted);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }
    this.notify();
  }

  getLogs(): string[] {
    return this.logs;
  }

  clearLogs(): void {
    this.logs = [];
    this.notify();
  }
}
