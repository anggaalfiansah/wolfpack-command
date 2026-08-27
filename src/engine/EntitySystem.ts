// src/engine/EntitySystem.ts
import type { IComponent, ISystem, SystemContext } from './types';

export class Entity {
  public components: Map<string, IComponent> = new Map();
  public isDead: boolean = false;
  public readonly id: string;
  public readonly type: string;
  public owner: string;

  constructor(id: string, type: string, owner: string = 'NEUTRAL') {
    this.id = id;
    this.type = type;
    this.owner = owner;
  }

  addComponent(component: IComponent): this {
    this.components.set(component.type, component);
    return this;
  }

  getComponent<T extends IComponent>(type: string): T | undefined {
    return this.components.get(type) as T | undefined;
  }

  hasComponent(type: string): boolean {
    return this.components.has(type);
  }

  hasAllComponents(types: string[]): boolean {
    return types.every(t => this.components.has(t));
  }

  removeComponent(type: string): boolean {
    return this.components.delete(type);
  }
}

export class EntitySystem {
  private entities: Map<string, Entity> = new Map();
  private systems: ISystem[] = [];

  addEntity(entity: Entity): void {
    this.entities.set(entity.id, entity);
  }

  removeEntity(id: string): boolean {
    return this.entities.delete(id);
  }

  getEntity(id: string): Entity | undefined {
    return this.entities.get(id);
  }

  getAllEntities(): Entity[] {
    return Array.from(this.entities.values());
  }

  getEntitiesWith(componentTypes: string[]): Entity[] {
    return Array.from(this.entities.values()).filter(
      e => !e.isDead && e.hasAllComponents(componentTypes)
    );
  }

  getEntitiesByType(type: string): Entity[] {
    return Array.from(this.entities.values()).filter(
      e => !e.isDead && e.type === type
    );
  }

  registerSystem(system: ISystem): void {
    this.systems.push(system);
  }

  unregisterSystem(systemId: string): void {
    this.systems = this.systems.filter(s => s.id !== systemId);
  }

  update(dt: number, context: SystemContext): void {
    // 1. Run each system against its matching entities
    for (const sys of this.systems) {
      const matching = this.getEntitiesWith(sys.requiredComponents);
      sys.update(matching, dt, context);
    }

    // 2. Remove dead entities
    for (const [id, ent] of this.entities.entries()) {
      if (ent.isDead) {
        this.entities.delete(id);
      }
    }
  }

  clear(): void {
    this.entities.clear();
  }
}
