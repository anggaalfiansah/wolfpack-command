// src/engine/Camera.ts

export class Camera {
  public x: number = 0;
  public y: number = 0;
  public rotation: number = 0; // in radians
  public zoom: number = 1.0;
  public viewportWidth: number = 600;
  public viewportHeight: number = 600;
  public centerX: number = 300;
  public centerY: number = 300;

  constructor(width: number = 600, height: number = 600) {
    this.viewportWidth = width;
    this.viewportHeight = height;
    this.centerX = width / 2;
    this.centerY = height / 2;
  }

  setViewport(width: number, height: number): void {
    this.viewportWidth = width;
    this.viewportHeight = height;
    this.centerX = width / 2;
    this.centerY = height / 2;
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  setRotation(rad: number): void {
    this.rotation = rad;
  }

  setZoom(zoom: number): void {
    this.zoom = zoom;
  }

  worldToScreen(wx: number, wy: number): { x: number; y: number } {
    const dx = wx - this.x;
    const dy = wy - this.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const relativeAngle = angle - this.rotation - Math.PI / 2;

    return {
      x: this.centerX + Math.cos(relativeAngle) * dist * this.zoom,
      y: this.centerY + Math.sin(relativeAngle) * dist * this.zoom,
    };
  }

  screenToWorld(sx: number, sy: number): { wx: number; wy: number } {
    const dx = (sx - this.centerX) / this.zoom;
    const dy = (sy - this.centerY) / this.zoom;
    const dist = Math.hypot(dx, dy);
    const screenAngle = Math.atan2(dy, dx);
    const worldAngle = screenAngle + this.rotation + Math.PI / 2;

    return {
      wx: this.x + Math.cos(worldAngle) * dist,
      wy: this.y + Math.sin(worldAngle) * dist,
    };
  }

  applyTransform(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.centerX, this.centerY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.centerX, -this.centerY);
  }

  restoreTransform(ctx: CanvasRenderingContext2D): void {
    ctx.restore();
  }
}
