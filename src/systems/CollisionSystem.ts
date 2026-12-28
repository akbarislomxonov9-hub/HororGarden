export interface AABBCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  enabled: boolean;
}

class CollisionSystemImpl {
  private colliders = new Map<string, AABBCollider>();

  public registerBox(
    id: string,
    centerX: number,
    centerZ: number,
    width: number,
    depth: number,
    enabled = true
  ): void {
    this.colliders.set(id, {
      id,
      minX: centerX - width / 2,
      maxX: centerX + width / 2,
      minZ: centerZ - depth / 2,
      maxZ: centerZ + depth / 2,
      enabled,
    });
  }

  public setEnabled(id: string, enabled: boolean): void {
    const c = this.colliders.get(id);
    if (c) c.enabled = enabled;
  }

  public unregister(id: string): void {
    this.colliders.delete(id);
  }

  public clear(): void {
    this.colliders.clear();
  }

  /**
   * Resolves horizontal circle-vs-AABB sliding collision in-place (zero GC).
   */
  public resolveCircle(pos: { x: number; z: number }, radius: number): void {
    // Run 2 iterations for clean corner sliding
    for (let iter = 0; iter < 2; iter++) {
      for (const box of this.colliders.values()) {
        if (!box.enabled) continue;
        const closestX = Math.max(box.minX, Math.min(pos.x, box.maxX));
        const closestZ = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            // Player center is inside box; push out along shortest axis
            const left = pos.x - box.minX;
            const right = box.maxX - pos.x;
            const top = pos.z - box.minZ;
            const bottom = box.maxZ - pos.z;
            const minPen = Math.min(left, right, top, bottom);
            if (minPen === left) pos.x = box.minX - radius;
            else if (minPen === right) pos.x = box.maxX + radius;
            else if (minPen === top) pos.z = box.minZ - radius;
            else pos.z = box.maxZ + radius;
          }
        }
      }
    }
  }
}

export const CollisionSystem = new CollisionSystemImpl();
