// src/engine/AudioManager.ts

export type SoundGenerator = (ctx: AudioContext) => void;

export interface SoundDefinition {
  id: string;
  category?: 'SFX' | 'UI' | 'MUSIC' | 'AMBIENCE';
  generator: SoundGenerator;
}

export class AudioManager {
  private audioCtx: AudioContext | null = null;
  private isMuted: boolean = false;
  private soundRegistry: Map<string, SoundDefinition> = new Map();
  private categoryMutes: Map<string, boolean> = new Map();

  constructor() {
    this.categoryMutes.set('SFX', false);
    this.categoryMutes.set('UI', false);
    this.categoryMutes.set('MUSIC', false);
    this.categoryMutes.set('AMBIENCE', false);
  }

  public get muted(): boolean {
    return this.isMuted;
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  public setMute(muted: boolean): void {
    this.isMuted = muted;
  }

  public setCategoryMute(category: string, muted: boolean): void {
    this.categoryMutes.set(category, muted);
  }

  public register(sound: SoundDefinition): void {
    this.soundRegistry.set(sound.id, sound);
  }

  public registerBatch(sounds: SoundDefinition[]): void {
    for (const s of sounds) {
      this.register(s);
    }
  }

  private getAudioContext(): AudioContext | null {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  public play(soundId: string): void {
    if (this.isMuted) return;

    const sound = this.soundRegistry.get(soundId);
    if (!sound) return;

    const cat = sound.category || 'SFX';
    if (this.categoryMutes.get(cat)) return;

    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      sound.generator(ctx);
    } catch (err) {
      console.warn(`[AudioManager] Error playing sound "${soundId}":`, err);
    }
  }
}
