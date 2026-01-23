/**
 * Collision detection utilities
 */
import Phaser from 'phaser';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CollisionResult {
  collides: boolean;
  overlap?: Phaser.Math.Vector2;
  normal?: Phaser.Math.Vector2;
}

/**
 * Check if two bounding boxes overlap
 */
export function checkBoxCollision(a: BoundingBox, b: BoundingBox): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Check if a point is inside a bounding box
 */
export function pointInBox(x: number, y: number, box: BoundingBox): boolean {
  return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
}

/**
 * Check if a sprite is within interaction range of a target
 */
export function isWithinRange(
  source: Phaser.GameObjects.Sprite,
  target: Phaser.GameObjects.Sprite | Phaser.Math.Vector2,
  range: number
): boolean {
  const targetX = target instanceof Phaser.Math.Vector2 ? target.x : target.x;
  const targetY = target instanceof Phaser.Math.Vector2 ? target.y : target.y;

  const distance = Phaser.Math.Distance.Between(source.x, source.y, targetX, targetY);
  return distance <= range;
}

/**
 * Get the nearest object from a list
 */
export function getNearestObject<T extends { x: number; y: number }>(
  sourceX: number,
  sourceY: number,
  objects: T[]
): T | null {
  if (objects.length === 0) return null;

  let nearest: T = objects[0];
  let minDistance = Phaser.Math.Distance.Between(sourceX, sourceY, nearest.x, nearest.y);

  for (let i = 1; i < objects.length; i++) {
    const distance = Phaser.Math.Distance.Between(sourceX, sourceY, objects[i].x, objects[i].y);
    if (distance < minDistance) {
      minDistance = distance;
      nearest = objects[i];
    }
  }

  return nearest;
}

/**
 * Check if movement from current position to target would cause collision
 */
export function wouldCollide(
  currentX: number,
  currentY: number,
  targetX: number,
  targetY: number,
  obstacles: BoundingBox[],
  spriteWidth: number,
  spriteHeight: number
): boolean {
  const targetBox: BoundingBox = {
    x: targetX - spriteWidth / 2,
    y: targetY - spriteHeight / 2,
    width: spriteWidth,
    height: spriteHeight,
  };

  for (const obstacle of obstacles) {
    if (checkBoxCollision(targetBox, obstacle)) {
      return true;
    }
  }

  return false;
}

/**
 * Get collision zones for an environment
 */
export interface CollisionZone {
  id: string;
  type: 'wall' | 'counter' | 'machine' | 'door' | 'interaction';
  bounds: BoundingBox;
  data?: Record<string, unknown>;
}

export class CollisionManager {
  private zones: CollisionZone[] = [];

  addZone(zone: CollisionZone): void {
    this.zones.push(zone);
  }

  removeZone(id: string): void {
    this.zones = this.zones.filter((z) => z.id !== id);
  }

  getZonesAtPoint(x: number, y: number): CollisionZone[] {
    return this.zones.filter((zone) => pointInBox(x, y, zone.bounds));
  }

  getZonesByType(type: CollisionZone['type']): CollisionZone[] {
    return this.zones.filter((zone) => zone.type === type);
  }

  getInteractionZoneAtPoint(x: number, y: number): CollisionZone | null {
    const zones = this.getZonesAtPoint(x, y);
    return zones.find((z) => z.type === 'interaction') || null;
  }

  clear(): void {
    this.zones = [];
  }
}
