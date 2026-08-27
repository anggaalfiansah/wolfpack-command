// src/engine/InputManager.ts

export type ActionCallback = (event?: KeyboardEvent) => void;

export interface ActionBinding {
  action: string;
  keys: string[]; // e.g. ['F', 'Shift+F', 'ArrowUp', 'KeyW']
}

export class InputManager {
  private keysPressed: Map<string, boolean> = new Map();
  private discreteActions: Map<string, ActionCallback[]> = new Map();
  private continuousActions: Map<string, ActionCallback[]> = new Map();
  private bindings: Map<string, string[]> = new Map();
  private isInitialized: boolean = false;

  public init(): void {
    if (this.isInitialized) return;
    this.isInitialized = true;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  public destroy(): void {
    if (!this.isInitialized) return;
    this.isInitialized = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.keysPressed.clear();
  }

  public bind(action: string, keys: string[]): void {
    const uppercaseKeys = keys.map(k => k.toUpperCase());
    this.bindings.set(action, uppercaseKeys);
  }

  public onAction(action: string, callback: ActionCallback): () => void {
    if (!this.discreteActions.has(action)) {
      this.discreteActions.set(action, []);
    }
    this.discreteActions.get(action)!.push(callback);

    return () => {
      const list = this.discreteActions.get(action);
      if (list) {
        this.discreteActions.set(action, list.filter(cb => cb !== callback));
      }
    };
  }

  public whileHeld(action: string, callback: ActionCallback): () => void {
    if (!this.continuousActions.has(action)) {
      this.continuousActions.set(action, []);
    }
    this.continuousActions.get(action)!.push(callback);

    return () => {
      const list = this.continuousActions.get(action);
      if (list) {
        this.continuousActions.set(action, list.filter(cb => cb !== callback));
      }
    };
  }

  public isActionActive(action: string): boolean {
    const keys = this.bindings.get(action);
    if (!keys) return false;

    return keys.some(key => {
      if (key.startsWith('SHIFT+')) {
        const rawKey = key.replace('SHIFT+', '');
        return this.keysPressed.get('SHIFT') && this.keysPressed.get(rawKey);
      }
      return this.keysPressed.get(key) === true;
    });
  }

  public updateContinuous(): void {
    for (const [action, callbacks] of this.continuousActions.entries()) {
      if (this.isActionActive(action)) {
        for (const cb of callbacks) {
          cb();
        }
      }
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const key = e.key.toUpperCase();
    this.keysPressed.set(key, true);
    if (e.shiftKey) {
      this.keysPressed.set('SHIFT', true);
    }

    // Match discrete actions
    for (const [action, keys] of this.bindings.entries()) {
      for (const k of keys) {
        if (k.startsWith('SHIFT+')) {
          const rawKey = k.replace('SHIFT+', '');
          if (e.shiftKey && key === rawKey) {
            this.triggerDiscrete(action, e);
            break;
          }
        } else if (!e.shiftKey && key === k) {
          this.triggerDiscrete(action, e);
          break;
        } else if (e.shiftKey && key === k && !keys.some(x => x.startsWith('SHIFT+'))) {
          this.triggerDiscrete(action, e);
          break;
        }
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const key = e.key.toUpperCase();
    this.keysPressed.set(key, false);
    if (!e.shiftKey) {
      this.keysPressed.set('SHIFT', false);
    }
  };

  private triggerDiscrete(action: string, e: KeyboardEvent): void {
    const callbacks = this.discreteActions.get(action);
    if (callbacks) {
      for (const cb of callbacks) {
        cb(e);
      }
    }
  }
}
