// src/engine/components/Movement.ts
import type { IComponent } from '../types';

export class MovementComponent implements IComponent {
  readonly type = 'Movement';

  public heading: number;
  public targetHeading: number;
  public speed: number;
  public targetSpeed: number;
  public targetDepth: number;
  public turnRate: number;
  public diveRate: number;
  public speedInertia: number;

  constructor(
    heading: number = 0,
    targetHeading: number = 0,
    speed: number = 0,
    targetSpeed: number = 0,
    targetDepth: number = 0,
    turnRate: number = 0.6,
    diveRate: number = 0.35,
    speedInertia: number = 0.04
  ) {
    this.heading = heading;
    this.targetHeading = targetHeading;
    this.speed = speed;
    this.targetSpeed = targetSpeed;
    this.targetDepth = targetDepth;
    this.turnRate = turnRate;
    this.diveRate = diveRate;
    this.speedInertia = speedInertia;
  }
}
