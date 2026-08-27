// src/engine/EventBus.ts

export type EventHandler<T = any> = (payload: T) => void;

export class EventBus {
  private handlers: Map<string, Set<EventHandler>> = new Map();

  on<T = any>(event: string, handler: EventHandler<T>): () => void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    this.handlers.get(event)!.add(handler);

    // Return unbind function
    return () => {
      this.off(event, handler);
    };
  }

  off<T = any>(event: string, handler: EventHandler<T>): void {
    const set = this.handlers.get(event);
    if (set) {
      set.delete(handler);
      if (set.size === 0) {
        this.handlers.delete(event);
      }
    }
  }

  emit<T = any>(event: string, payload?: T): void {
    const set = this.handlers.get(event);
    if (set) {
      // Create a snapshot in case handlers mutate subscriptions during dispatch
      const targets = Array.from(set);
      for (const fn of targets) {
        try {
          fn(payload);
        } catch (err) {
          console.error(`[EventBus] Error in handler for event "${event}":`, err);
        }
      }
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}
