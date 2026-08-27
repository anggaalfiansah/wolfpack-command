// src/engine/components/Health.ts
import type { IComponent } from '../types';

export class HealthComponent implements IComponent {
  readonly type = 'Health';

  public current: number;
  public max: number;
  public isDead: boolean;

  constructor(current: number = 100, max: number = 100, isDead: boolean = false) {
    this.current = current;
    this.max = max;
    this.isDead = isDead;
  }

  damage(amount: number): number {
    this.current = Math.max(0, this.current - amount);
    if (this.current <= 0) {
      this.isDead = true;
    }
    return this.current;
  }

  heal(amount: number): number {
    if (this.isDead) return 0;
    this.current = Math.min(this.max, this.current + amount);
    return this.current;
  }
}
