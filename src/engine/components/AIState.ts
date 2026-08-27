// src/engine/components/AIState.ts
import type { IComponent } from '../types';

export class AIStateComponent implements IComponent {
  readonly type = 'AIState';

  public state: string;
  public alerted: boolean;
  public alertTimer: number;
  public patrolTimer: number;
  public searchTimer: number;
  public lockTimer: number;
  public targetLocked: boolean;
  public targetWx?: number;
  public targetWy?: number;
  public zigzagTimer: number;
  public zigzagOffset: number;
  public evadeHeading: number | null;
  public evadeTimer?: number;
  public patrolCenterWx?: number;
  public patrolCenterWy?: number;
  public targetEntityId?: string;
  public allyOrder?: string;

  constructor(
    state: string = 'PATROL',
    alerted: boolean = false,
    alertTimer: number = 0,
    patrolTimer: number = 0,
    searchTimer: number = 0,
    lockTimer: number = 0,
    targetLocked: boolean = false,
    targetWx?: number,
    targetWy?: number,
    zigzagTimer: number = 0,
    zigzagOffset: number = 0,
    evadeHeading: number | null = null,
    patrolCenterWx?: number,
    patrolCenterWy?: number,
    targetEntityId?: string,
    allyOrder?: string
  ) {
    this.state = state;
    this.alerted = alerted;
    this.alertTimer = alertTimer;
    this.patrolTimer = patrolTimer;
    this.searchTimer = searchTimer;
    this.lockTimer = lockTimer;
    this.targetLocked = targetLocked;
    this.targetWx = targetWx;
    this.targetWy = targetWy;
    this.zigzagTimer = zigzagTimer;
    this.zigzagOffset = zigzagOffset;
    this.evadeHeading = evadeHeading;
    this.patrolCenterWx = patrolCenterWx;
    this.patrolCenterWy = patrolCenterWy;
    this.targetEntityId = targetEntityId;
    this.allyOrder = allyOrder;
  }
}
