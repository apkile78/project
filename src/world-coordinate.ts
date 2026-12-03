/**
 * Precision-preserving coordinates for one continuous simulation space.
 *
 * Each axis is stored as an arbitrary-size integer count of sub-milliscale cells
 * plus a sub-cell offset. The cell index can grow beyond Number.MAX_SAFE_INTEGER
 * without losing low-order position information. The offset is normalized to
 * [-CELL_SIZE / 2, CELL_SIZE / 2), retaining roughly 1e-19 simulation-unit resolution.
 *
 * These are coordinate units, not a claim that the current toy physics is SI-calibrated.
 */
export const COORDINATE_CELL_SIZE = 1e-3;

export type AxisCoordinate = Readonly<{
  cell: bigint;
  offset: number;
}>;

export type WorldPosition = Readonly<{
  x: AxisCoordinate;
  y: AxisCoordinate;
  z: AxisCoordinate;
}>;

export type WorldVector = Readonly<{
  x: number;
  y: number;
  z: number;
}>;

function normalizeAxis(cell: bigint, offset: number): AxisCoordinate {
  if (!Number.isFinite(offset)) throw new RangeError("Coordinate offset must be finite");
  // Center the residual around zero. This avoids subtracting nearly equal
  // cell-sized values for tiny negative movements across the origin.
  const halfCell = COORDINATE_CELL_SIZE / 2;
  const carry = Math.floor((offset + halfCell) / COORDINATE_CELL_SIZE);
  const normalizedOffset = offset - carry * COORDINATE_CELL_SIZE;
  return { cell: cell + BigInt(carry), offset: normalizedOffset };
}

function axisFromNumber(value: number): AxisCoordinate {
  if (!Number.isFinite(value)) throw new RangeError("Position components must be finite");
  const whole = Math.trunc(value);
  const fraction = value - whole;
  const subCell = Math.round(fraction / COORDINATE_CELL_SIZE);
  return normalizeAxis(BigInt(whole) * 1000n + BigInt(subCell), fraction - subCell * COORDINATE_CELL_SIZE);
}

function addAxis(axis: AxisCoordinate, delta: number): AxisCoordinate {
  if (!Number.isFinite(delta)) throw new RangeError("Position changes must be finite");
  const whole = Math.trunc(delta);
  const fraction = delta - whole;
  const subCell = Math.round(fraction / COORDINATE_CELL_SIZE);
  const deltaCell = BigInt(whole) * 1000n + BigInt(subCell);
  return normalizeAxis(axis.cell + deltaCell, axis.offset + fraction - subCell * COORDINATE_CELL_SIZE);
}

function subtractAxis(a: AxisCoordinate, b: AxisCoordinate): number {
  const cellDifference = a.cell - b.cell;
  const wholeCellDifference = Number(cellDifference);
  return wholeCellDifference * COORDINATE_CELL_SIZE + (a.offset - b.offset);
}

export function worldPosition(x = 0, y = 0, z = 0): WorldPosition {
  return { x: axisFromNumber(x), y: axisFromNumber(y), z: axisFromNumber(z) };
}

export function addWorldVector(position: WorldPosition, vector: WorldVector): WorldPosition {
  return {
    x: addAxis(position.x, vector.x),
    y: addAxis(position.y, vector.y),
    z: addAxis(position.z, vector.z),
  };
}

/** Return b - a. Subtracting cell indices first preserves nearby differences at huge absolute positions. */
export function worldDifference(a: WorldPosition, b: WorldPosition): WorldVector {
  return {
    x: subtractAxis(b.x, a.x),
    y: subtractAxis(b.y, a.y),
    z: subtractAxis(b.z, a.z),
  };
}

/** Human-readable absolute coordinate without converting the large cell index to a lossy Number. */
export function formatAxisCoordinate(axis: AxisCoordinate): string {
  const safeLimit = BigInt(Number.MAX_SAFE_INTEGER);
  if (axis.cell <= safeLimit && axis.cell >= -safeLimit) {
    const value = Number(axis.cell) * COORDINATE_CELL_SIZE + axis.offset;
    return value.toPrecision(5);
  }
  return `${axis.cell.toString()} cells + ${axis.offset.toExponential(2)} wu`;
}
