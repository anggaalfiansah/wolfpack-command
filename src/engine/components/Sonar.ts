// src/engine/components/Sonar.ts
import type { IComponent } from '../types';

export class SonarComponent implements IComponent {
  readonly type = 'Sonar';

  public noiseLevel: number;
  public detectable: boolean;
  public dieselOn: boolean;
  public battery: number;
  public maxBattery: number;
  public oxygen: number;
  public maxOxygen: number;
  public pingTimer: number;

  constructor(
    noiseLevel: number = 1.0,
    detectable: boolean = true,
    dieselOn: boolean = false,
    battery: number = 2000,
    maxBattery: number = 2000,
    oxygen: number = 8000,
    maxOxygen: number = 8000,
    pingTimer: number = 0
  ) {
    this.noiseLevel = noiseLevel;
    this.detectable = detectable;
    this.dieselOn = dieselOn;
    this.battery = battery;
    this.maxBattery = maxBattery;
    this.oxygen = oxygen;
    this.maxOxygen = maxOxygen;
    this.pingTimer = pingTimer;
  }
}
