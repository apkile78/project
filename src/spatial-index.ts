import {
  COORDINATE_CELL_SIZE,
  worldDifference,
  type WorldPosition,
} from "./world-coordinate.ts";

type BucketCoordinate = Readonly<{ x: bigint; y: bigint; z: bigint }>;

function floorDivide(value: bigint, divisor: bigint): bigint {
  const quotient = value / divisor;
  const remainder = value % divisor;
  return remainder < 0n ? quotient - 1n : quotient;
}

/**
 * An unbounded sparse index for local spatial queries.
 *
 * Buckets are aligned to the world origin and represented by BigInt indices,
 * so the index has no fixed world bounds and remains useful at huge coordinates.
 * This index does not approximate or replace long-range force calculations.
 */
export class SparseSpatialIndex<T> {
  private readonly buckets = new Map<string, { coordinate: BucketCoordinate; items: T[] }>();
  private readonly bucketCellCount: bigint;
  private readonly bucketSize: number;

  constructor(bucketSize = 1) {
    if (!Number.isFinite(bucketSize) || bucketSize <= 0) {
      throw new RangeError("Bucket size must be a positive finite number");
    }

    const cells = bucketSize / COORDINATE_CELL_SIZE;
    const roundedCells = Math.round(cells);
    if (!Number.isSafeInteger(roundedCells) || roundedCells < 1 ||
        Math.abs(cells - roundedCells) > 1e-9) {
      throw new RangeError("Bucket size must be a safe integer multiple of coordinate cell size");
    }

    this.bucketSize = bucketSize;
    this.bucketCellCount = BigInt(roundedCells);
  }

  get size(): number {
    let count = 0;
    for (const bucket of this.buckets.values()) count += bucket.items.length;
    return count;
  }

  clear(): void {
    this.buckets.clear();
  }

  rebuild(items: readonly T[], getPosition: (item: T) => WorldPosition): void {
    this.clear();
    this.positionOf = getPosition;
    for (const item of items) {
      const coordinate = this.bucketFor(getPosition(item));
      const key = this.key(coordinate);
      let bucket = this.buckets.get(key);
      if (!bucket) {
        bucket = { coordinate, items: [] };
        this.buckets.set(key, bucket);
      }
      bucket.items.push(item);
    }
  }

  /** Return indexed items whose exact world-space distance is <= radius. */
  query(position: WorldPosition, radius: number): T[] {
    if (!Number.isFinite(radius) || radius < 0) {
      throw new RangeError("Query radius must be finite and non-negative");
    }

    const center = this.bucketFor(position);
    // Build a conservative bucket reach using BigInt arithmetic. Converting
    // radius / bucketSize to Number could overflow for extreme finite radii.
    const reach = (BigInt(Math.ceil(radius)) * 1000n) / this.bucketCellCount + 2n;
    const matches: T[] = [];

    const inspect = (bucket: { coordinate: BucketCoordinate; items: T[] } | undefined): void => {
      if (!bucket) return;
      for (const item of bucket.items) {
        const delta = worldDifference(position, this.positionOf(item));
        if (Math.hypot(delta.x, delta.y, delta.z) <= radius) matches.push(item);
      }
    };

    if (reach <= 16n) {
      // Small local queries use direct sparse-map lookups: work depends on the
      // query volume, not on the total number of occupied regions.
      for (let x = center.x - reach; x <= center.x + reach; x++) {
        for (let y = center.y - reach; y <= center.y + reach; y++) {
          for (let z = center.z - reach; z <= center.z + reach; z++) {
            inspect(this.buckets.get(this.key({ x, y, z })));
          }
        }
      }
    } else {
      // Very broad queries avoid iterating an enormous empty bucket volume.
      for (const bucket of this.buckets.values()) {
        const { x, y, z } = bucket.coordinate;
        if (absoluteBigInt(x - center.x) <= reach &&
            absoluteBigInt(y - center.y) <= reach &&
            absoluteBigInt(z - center.z) <= reach) {
          inspect(bucket);
        }
      }
    }

    return matches;
  }

  // Set by rebuild for the duration of an index snapshot.
  private positionOf: (item: T) => WorldPosition = () => {
    throw new Error("Spatial index has not been built");
  };

  private bucketFor(position: WorldPosition): BucketCoordinate {
    const axisBucket = (axis: WorldPosition["x"]): bigint => {
      let bucket = floorDivide(axis.cell, this.bucketCellCount);
      // Axis offsets are centered around zero. At an exact bucket boundary,
      // a negative residual lies just below that boundary.
      if (axis.offset < 0 && axis.cell % this.bucketCellCount === 0n) bucket -= 1n;
      return bucket;
    };

    return { x: axisBucket(position.x), y: axisBucket(position.y), z: axisBucket(position.z) };
  }

  private key(coordinate: BucketCoordinate): string {
    return `${coordinate.x},${coordinate.y},${coordinate.z}`;
  }
}

function absoluteBigInt(value: bigint): bigint {
  return value < 0n ? -value : value;
}
