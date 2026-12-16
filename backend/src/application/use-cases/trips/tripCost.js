/**
 * Trip cost = distance x the vehicle's cost per km (snapshotted on the trip).
 *
 * Three distances exist for a trip:
 *   estimated - sum of each stop's expectedMileage (shortest driving route)
 *   actual    - sum of each stop's driverMileage (what was really driven)
 *   odometer  - final meter reading minus the starting reading (the meter
 *               reading taken before heading to the first stop)
 *
 * On completion both the actual-based and odometer-based costs are stored,
 * and `totalCost` is whichever the admin chose as the official basis.
 */
const round2 = (n) => Math.round(n * 100) / 100;

const num = (v) => {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// Sum of one stop field, or null when no stop has a value (so "unknown" is not shown as 0 km).
function sumField(stops, field) {
  const values = (stops || []).map((s) => num(s[field])).filter((v) => v != null);
  return values.length ? round2(values.reduce((a, b) => a + b, 0)) : null;
}

function costOf(rate, km) {
  const r = num(rate);
  return r == null || km == null ? null : round2(r * km);
}

function estimatedDistanceKm(stops) {
  return sumField(stops, 'expectedMileage');
}

function actualDistanceKm(stops) {
  return sumField(stops, 'driverMileage');
}

function odometerDistanceKm(stops, finalReading) {
  const end = num(finalReading);
  const first = [...(stops || [])]
    .filter((s) => num(s.odometerReading) != null)
    .sort((a, b) => (a.sequenceNo ?? 0) - (b.sequenceNo ?? 0))[0];
  const start = first ? num(first.odometerReading) : null;
  if (end == null || start == null || end < start) return null;
  return round2(end - start);
}

/** Cost figures known as soon as the trip has a vehicle and stops. */
function estimate(rate, stops) {
  const km = estimatedDistanceKm(stops);
  return { estimatedDistanceKm: km, estimatedCost: costOf(rate, km) };
}

/**
 * Final figures when a trip completes. `basis` is the official basis
 * ('actual' | 'odometer'); if that distance is missing the other is used and
 * the recorded costBasis says which one was really applied.
 */
function finalize(rate, stops, finalReading, basis = 'odometer') {
  const actualKm = actualDistanceKm(stops);
  const odometerKm = odometerDistanceKm(stops, finalReading);
  const actualCost = costOf(rate, actualKm);
  const odometerCost = costOf(rate, odometerKm);

  const order = basis === 'odometer' ? ['odometer', 'actual'] : ['actual', 'odometer'];
  const byBasis = { actual: actualCost, odometer: odometerCost };
  const costBasis = order.find((b) => byBasis[b] != null) || null;

  return {
    actualDistanceKm: actualKm,
    actualCost,
    odometerDistanceKm: odometerKm,
    odometerCost,
    totalCost: costBasis ? byBasis[costBasis] : null,
    costBasis,
  };
}

module.exports = { estimate, finalize, estimatedDistanceKm, actualDistanceKm, odometerDistanceKm, costOf };
