// src/engine/components/Weapons.ts
import type { IComponent } from '../types';

export class WeaponsComponent implements IComponent {
  readonly type = 'Weapons';

  public tubes: number;
  public maxTubes: number;
  public reloadTimer: number;
  public deckGunAmmo: number;
  public deckGunTimer: number;
  public deckGunMode: boolean;
  public dropTimer: number;

  constructor(
    tubes: number = 5,
    maxTubes: number = 5,
    reloadTimer: number = 0,
    deckGunAmmo: number = 100,
    deckGunTimer: number = 0,
    deckGunMode: boolean = false,
    dropTimer: number = 0
  ) {
    this.tubes = tubes;
    this.maxTubes = maxTubes;
    this.reloadTimer = reloadTimer;
    this.deckGunAmmo = deckGunAmmo;
    this.deckGunTimer = deckGunTimer;
    this.deckGunMode = deckGunMode;
    this.dropTimer = dropTimer;
  }
}
