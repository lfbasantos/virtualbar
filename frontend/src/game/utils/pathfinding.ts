/**
 * Pathfinding utility using EasyStar.js
 */
import EasyStar from 'easystarjs';

export interface PathPoint {
  x: number;
  y: number;
}

export interface PathfindingConfig {
  tileSize: number;
  mapWidth: number;
  mapHeight: number;
  walkableTiles: number[];
}

export class Pathfinding {
  private easyStar: EasyStar.js;
  private tileSize: number;
  private grid: number[][] = [];

  constructor(config: PathfindingConfig) {
    this.easyStar = new EasyStar.js();
    this.tileSize = config.tileSize;

    // Initialize grid (all walkable for now)
    this.grid = [];
    const tilesX = Math.ceil(config.mapWidth / config.tileSize);
    const tilesY = Math.ceil(config.mapHeight / config.tileSize);

    for (let y = 0; y < tilesY; y++) {
      const row: number[] = [];
      for (let x = 0; x < tilesX; x++) {
        row.push(0); // 0 = walkable
      }
      this.grid.push(row);
    }

    this.easyStar.setGrid(this.grid);
    this.easyStar.setAcceptableTiles(config.walkableTiles);
    this.easyStar.enableDiagonals();
    this.easyStar.enableCornerCutting();
  }

  /**
   * Set a tile as walkable or not
   */
  setTile(tileX: number, tileY: number, walkable: boolean): void {
    if (this.grid[tileY] && this.grid[tileY][tileX] !== undefined) {
      this.grid[tileY][tileX] = walkable ? 0 : 1;
      this.easyStar.setGrid(this.grid);
    }
  }

  /**
   * Set collision from a tilemap layer
   */
  setCollisionFromTilemap(collisionData: boolean[][]): void {
    for (let y = 0; y < collisionData.length; y++) {
      for (let x = 0; x < collisionData[y].length; x++) {
        if (this.grid[y] && this.grid[y][x] !== undefined) {
          this.grid[y][x] = collisionData[y][x] ? 1 : 0;
        }
      }
    }
    this.easyStar.setGrid(this.grid);
  }

  /**
   * Find a path between two world coordinates
   */
  findPath(
    startX: number,
    startY: number,
    endX: number,
    endY: number
  ): Promise<PathPoint[] | null> {
    return new Promise((resolve) => {
      const startTileX = Math.floor(startX / this.tileSize);
      const startTileY = Math.floor(startY / this.tileSize);
      const endTileX = Math.floor(endX / this.tileSize);
      const endTileY = Math.floor(endY / this.tileSize);

      // Check bounds
      if (
        startTileX < 0 ||
        startTileY < 0 ||
        endTileX < 0 ||
        endTileY < 0 ||
        startTileY >= this.grid.length ||
        endTileY >= this.grid.length ||
        startTileX >= (this.grid[0]?.length ?? 0) ||
        endTileX >= (this.grid[0]?.length ?? 0)
      ) {
        resolve(null);
        return;
      }

      this.easyStar.findPath(startTileX, startTileY, endTileX, endTileY, (path) => {
        if (path === null) {
          resolve(null);
        } else {
          // Convert tile coordinates to world coordinates
          const worldPath = path.map((point) => ({
            x: point.x * this.tileSize + this.tileSize / 2,
            y: point.y * this.tileSize + this.tileSize / 2,
          }));
          resolve(worldPath);
        }
      });

      this.easyStar.calculate();
    });
  }

  /**
   * Process pending pathfinding calculations
   */
  calculate(): void {
    this.easyStar.calculate();
  }

  /**
   * Cancel all pending pathfinding
   */
  cancelPath(): void {
    // EasyStar doesn't have a direct cancel, but we can stop processing
    // by not calling calculate()
  }

  /**
   * Check if a tile is walkable
   */
  isWalkable(worldX: number, worldY: number): boolean {
    const tileX = Math.floor(worldX / this.tileSize);
    const tileY = Math.floor(worldY / this.tileSize);

    if (
      tileY < 0 ||
      tileY >= this.grid.length ||
      tileX < 0 ||
      tileX >= (this.grid[0]?.length ?? 0)
    ) {
      return false;
    }

    return this.grid[tileY][tileX] === 0;
  }
}

// Singleton instance
let pathfindingInstance: Pathfinding | null = null;

export function initPathfinding(config: PathfindingConfig): Pathfinding {
  pathfindingInstance = new Pathfinding(config);
  return pathfindingInstance;
}

export function getPathfinding(): Pathfinding | null {
  return pathfindingInstance;
}
