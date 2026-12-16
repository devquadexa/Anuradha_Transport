/**
 * Pure calculation layer for the Daily / Monthly summary reports.
 *
 * Every builder takes the trips of one period (each with its stops) and returns
 *   { cards: [{ label, value, hint? }], tables: [{ id, title, columns, rows, totals? }] }
 * where a column is { key, label, type } and `type` drives formatting in both
 * the on-screen table and the Excel export:
 *   text | int | km | money | pct | status | duration (minutes)
 *
 * Reports are bucketed by the trip's SCHEDULED date (the same field the trips
 * list filters on).
 */

export const REPORTS = [
  { id: 'trips', label: 'Trip Summary' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'distance', label: 'Distance' },
  { id: 'drivers', label: 'Drivers' },
  { id: 'cost', label: 'Trip Cost' },
];

// ---- dates -----------------------------------------------------------------
const pad = (n) => String(n).padStart(2, '0');
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISODate(new Date());
export const currentMonth = () => todayISO().slice(0, 7);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** mode 'daily' + 'YYYY-MM-DD'  |  mode 'monthly' + 'YYYY-MM'  ->  { dateFrom, dateTo, label } */
export function periodRange(mode, value) {
  if (mode === 'daily') {
    const [y, m, d] = value.split('-').map(Number);
    return { dateFrom: value, dateTo: value, label: `${pad(d)} ${MONTHS[m - 1]} ${y}` };
  }
  const [y, m] = value.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return { dateFrom: `${value}-01`, dateTo: `${value}-${pad(last)}`, label: `${MONTHS[m - 1]} ${y}` };
}

// ---- helpers ---------------------------------------------------------------
const num = (v) => {
  if (v == null || v === '') return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const round2 = (n) => Math.round(n * 100) / 100;
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : null);
const dayOf = (trip) => String(trip.scheduledDate || '').slice(0, 10);
const driverName = (trip) => (trip.driver ? `${trip.driver.firstName} ${trip.driver.lastName}`.trim() : 'Unassigned');
const routeOf = (trip) => `${trip.origin || ''} → ${trip.destination || ''}`;
const stopsOf = (trip) => trip.stops || [];
const sum = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0);

function groupBy(items, keyFn) {
  const map = new Map();
  items.forEach((item) => {
    const k = keyFn(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(item);
  });
  return map;
}

const delivered = (s) => s.status === 'delivered';
const skipped = (s) => s.status === 'skipped';

// Stops of cancelled trips never happened, so they are left out of delivery figures.
const liveTrips = (trips) => trips.filter((t) => t.status !== 'cancelled');

function statusCounts(trips) {
  const c = { total: trips.length, completed: 0, inProgress: 0, pending: 0, cancelled: 0 };
  trips.forEach((t) => {
    if (t.status === 'completed') c.completed += 1;
    else if (t.status === 'in_progress') c.inProgress += 1;
    else if (t.status === 'cancelled') c.cancelled += 1;
    else c.pending += 1; // pending + assigned
  });
  // Completion rate ignores cancelled trips - they were never going to run.
  c.rate = pct(c.completed, c.total - c.cancelled);
  return c;
}

function deliveryCounts(trips) {
  const stops = liveTrips(trips).flatMap(stopsOf);
  const d = stops.filter(delivered).length;
  const s = stops.filter(skipped).length;
  return { trips: liveTrips(trips).length, stops: stops.length, delivered: d, skipped: s, outstanding: stops.length - d - s, rate: pct(d, stops.length) };
}

function tripDistances(trip) {
  const stops = stopsOf(trip);
  const shortest = sum(stops, (s) => num(s.expectedMileage));
  const gps = sum(stops, (s) => num(s.gpsMileage));
  const actual = sum(stops, (s) => num(s.driverMileage));
  const odometer = num(trip.finalOdometerReading);
  return {
    shortest: round2(shortest),
    gps: round2(gps),
    actual: round2(actual),
    odometer: round2(odometer),
    actualVsShortest: round2(actual - shortest),
    odometerVsActual: round2(odometer - actual),
    odometerVsShortest: round2(odometer - shortest),
  };
}

// ---- 1. Trip Summary -------------------------------------------------------
export function buildTripSummary(trips, mode) {
  const c = statusCounts(trips);
  const cards = [
    { label: 'Total trips', value: c.total },
    { label: 'Completed', value: c.completed },
    { label: 'In progress', value: c.inProgress },
    { label: 'Pending / assigned', value: c.pending },
    { label: 'Cancelled', value: c.cancelled },
    { label: 'Completion rate', value: c.rate == null ? '—' : `${c.rate}%`, hint: 'Excludes cancelled trips' },
  ];

  if (mode === 'daily') {
    return {
      cards,
      tables: [
        {
          id: 'trips',
          title: 'Trips',
          columns: [
            { key: 'tripNumber', label: 'Trip #', type: 'text' },
            { key: 'route', label: 'Route', type: 'text' },
            { key: 'driver', label: 'Driver', type: 'text' },
            { key: 'vehicle', label: 'Vehicle', type: 'text' },
            { key: 'status', label: 'Status', type: 'status' },
          ],
          rows: trips.map((t) => ({
            tripNumber: t.tripNumber,
            route: routeOf(t),
            driver: driverName(t),
            vehicle: t.vehicle?.plateNumber || '—',
            status: t.status,
          })),
        },
      ],
    };
  }

  const rows = [...groupBy(trips, dayOf)]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, list]) => {
      const s = statusCounts(list);
      return { date, total: s.total, completed: s.completed, inProgress: s.inProgress, pending: s.pending, cancelled: s.cancelled, rate: s.rate };
    });
  return {
    cards,
    tables: [
      {
        id: 'by-day',
        title: 'By day',
        columns: [
          { key: 'date', label: 'Date', type: 'text' },
          { key: 'total', label: 'Trips', type: 'int' },
          { key: 'completed', label: 'Completed', type: 'int' },
          { key: 'inProgress', label: 'In progress', type: 'int' },
          { key: 'pending', label: 'Pending / assigned', type: 'int' },
          { key: 'cancelled', label: 'Cancelled', type: 'int' },
          { key: 'rate', label: 'Completion %', type: 'pct' },
        ],
        rows,
        totals: { date: 'Total', total: c.total, completed: c.completed, inProgress: c.inProgress, pending: c.pending, cancelled: c.cancelled, rate: c.rate },
      },
    ],
  };
}

// ---- 2. Delivery -----------------------------------------------------------
export function buildDelivery(trips, mode) {
  const t = deliveryCounts(trips);
  const cards = [
    { label: 'Total stops', value: t.stops },
    { label: 'Delivered', value: t.delivered },
    { label: 'Skipped', value: t.skipped },
    { label: 'Outstanding', value: t.outstanding, hint: 'Pending or arrived, not yet delivered' },
    { label: 'Delivery rate', value: t.rate == null ? '—' : `${t.rate}%`, hint: 'Delivered ÷ all stops' },
  ];

  const cols = (first) => [
    first,
    { key: 'trips', label: 'Trips', type: 'int' },
    { key: 'stops', label: 'Stops', type: 'int' },
    { key: 'delivered', label: 'Delivered', type: 'int' },
    { key: 'skipped', label: 'Skipped', type: 'int' },
    { key: 'outstanding', label: 'Outstanding', type: 'int' },
    { key: 'rate', label: 'Delivery %', type: 'pct' },
  ];

  const byDriver = [...groupBy(liveTrips(trips), driverName)]
    .map(([name, list]) => ({ driver: name, ...deliveryCounts(list) }))
    .sort((a, b) => b.stops - a.stops);

  const tables = [
    {
      id: 'by-driver',
      title: 'By driver',
      columns: cols({ key: 'driver', label: 'Driver', type: 'text' }),
      rows: byDriver,
      totals: { driver: 'Total', ...t },
    },
  ];

  if (mode === 'monthly') {
    const byDay = [...groupBy(liveTrips(trips), dayOf)]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, list]) => ({ date, ...deliveryCounts(list) }));
    tables.unshift({
      id: 'by-day',
      title: 'By day',
      columns: cols({ key: 'date', label: 'Date', type: 'text' }),
      rows: byDay,
      totals: { date: 'Total', ...t },
    });
  }
  return { cards, tables };
}

// ---- 3. Distance -----------------------------------------------------------
const DISTANCE_COLUMNS = [
  { key: 'shortest', label: 'Shortest path (km)', type: 'km' },
  { key: 'gps', label: 'GPS (km)', type: 'km' },
  { key: 'actual', label: 'Actual mileage (km)', type: 'km' },
  { key: 'odometer', label: 'Final odometer (km)', type: 'km' },
  { key: 'actualVsShortest', label: 'Actual − Shortest', type: 'km' },
  { key: 'odometerVsActual', label: 'Odometer − Actual', type: 'km' },
  { key: 'odometerVsShortest', label: 'Odometer − Shortest', type: 'km' },
];
const DISTANCE_KEYS = DISTANCE_COLUMNS.map((c) => c.key);

function sumDistances(list) {
  const out = {};
  DISTANCE_KEYS.forEach((k) => { out[k] = round2(sum(list, (d) => d[k])); });
  return out;
}

export function buildDistance(trips, mode) {
  // Distances only mean something once the trip has been driven.
  const done = trips.filter((t) => t.status === 'completed').map((t) => ({ trip: t, ...tripDistances(t) }));
  const total = sumDistances(done);
  const overPct = total.shortest > 0 ? Math.round((total.actualVsShortest / total.shortest) * 1000) / 10 : null;

  const cards = [
    { label: 'Completed trips', value: done.length },
    { label: 'Shortest path', value: `${total.shortest.toLocaleString()} km` },
    { label: 'Actual mileage', value: `${total.actual.toLocaleString()} km` },
    { label: 'Final odometer', value: `${total.odometer.toLocaleString()} km` },
    {
      label: 'Actual vs shortest',
      value: `${total.actualVsShortest > 0 ? '+' : ''}${total.actualVsShortest.toLocaleString()} km`,
      hint: overPct == null ? undefined : `${overPct > 0 ? '+' : ''}${overPct}% against the shortest path`,
    },
  ];

  const tripTable = {
    id: 'trips',
    title: 'Trips',
    columns: [
      { key: 'tripNumber', label: 'Trip #', type: 'text' },
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'driver', label: 'Driver', type: 'text' },
      ...DISTANCE_COLUMNS,
    ],
    rows: done.map((d) => ({ tripNumber: d.trip.tripNumber, date: dayOf(d.trip), driver: driverName(d.trip), ...d })),
    totals: { tripNumber: 'Total', date: '', driver: '', ...total },
  };

  if (mode === 'daily') return { cards, tables: [tripTable] };

  const byDriver = [...groupBy(done, (d) => driverName(d.trip))]
    .map(([name, list]) => ({ driver: name, trips: list.length, ...sumDistances(list) }))
    .sort((a, b) => b.actual - a.actual);
  return {
    cards,
    tables: [
      {
        id: 'by-driver',
        title: 'By driver',
        columns: [{ key: 'driver', label: 'Driver', type: 'text' }, { key: 'trips', label: 'Trips', type: 'int' }, ...DISTANCE_COLUMNS],
        rows: byDriver,
        totals: { driver: 'Total', trips: done.length, ...total },
      },
      tripTable,
    ],
  };
}

// ---- 4. Drivers ------------------------------------------------------------
export function buildDrivers(trips) {
  const assigned = trips.filter((t) => t.driver);
  const rows = [...groupBy(assigned, driverName)]
    .map(([name, list]) => {
      const live = liveTrips(list);
      const d = deliveryCounts(list);
      const completed = list.filter((t) => t.status === 'completed');
      const durations = completed
        .filter((t) => t.startedAt && t.completedAt)
        .map((t) => (new Date(t.completedAt) - new Date(t.startedAt)) / 60000)
        .filter((m) => m >= 0);
      return {
        driver: name,
        trips: list.length,
        completed: completed.length,
        cancelled: list.length - live.length,
        stops: d.stops,
        delivered: d.delivered,
        rate: d.rate,
        km: round2(sum(completed, (t) => tripDistances(t).actual)),
        rejected: list.filter((t) => t.approvalStatus === 'rejected').length,
        avgDuration: durations.length ? Math.round(sum(durations, (m) => m) / durations.length) : null,
      };
    })
    .sort((a, b) => b.trips - a.trips || a.driver.localeCompare(b.driver));

  const t = deliveryCounts(assigned);
  const totalKm = round2(sum(rows, (r) => r.km));
  const cards = [
    { label: 'Drivers with trips', value: rows.length },
    { label: 'Trips', value: assigned.length },
    { label: 'Completed', value: sum(rows, (r) => r.completed) },
    { label: 'Total actual km', value: `${totalKm.toLocaleString()} km` },
    { label: 'Delivery rate', value: t.rate == null ? '—' : `${t.rate}%` },
  ];

  return {
    cards,
    tables: [
      {
        id: 'drivers',
        title: 'Driver performance',
        columns: [
          { key: 'driver', label: 'Driver', type: 'text' },
          { key: 'trips', label: 'Trips', type: 'int' },
          { key: 'completed', label: 'Completed', type: 'int' },
          { key: 'cancelled', label: 'Cancelled', type: 'int' },
          { key: 'stops', label: 'Stops', type: 'int' },
          { key: 'delivered', label: 'Delivered', type: 'int' },
          { key: 'rate', label: 'Delivery %', type: 'pct' },
          { key: 'km', label: 'Actual km', type: 'km' },
          { key: 'rejected', label: 'Rejected', type: 'int' },
          { key: 'avgDuration', label: 'Avg duration', type: 'duration' },
        ],
        rows,
        totals: {
          driver: 'Total',
          trips: assigned.length,
          completed: sum(rows, (r) => r.completed),
          cancelled: sum(rows, (r) => r.cancelled),
          stops: t.stops,
          delivered: t.delivered,
          rate: t.rate,
          km: totalKm,
          rejected: sum(rows, (r) => r.rejected),
          avgDuration: null,
        },
      },
    ],
  };
}

// ---- 5. Trip Cost ----------------------------------------------------------
// Cost = distance x the vehicle's rate (locked on the trip when it completed).
// Figures cover COMPLETED trips; trips finished without a vehicle or distance
// have no cost and are counted separately so gaps in the data are visible.
const tripKm = (t) => num(t.costBasis === 'odometer' ? t.odometerDistanceKm : t.actualDistanceKm);
const hasCost = (t) => t.totalCost != null && t.totalCost !== '';
const customerName = (t) => t.customer?.companyName || 'Unknown customer';
const vehicleName = (t) => t.vehicle?.plateNumber || 'No vehicle';
const lkr = (n) => `LKR ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function costRow(label, key, list) {
  const cost = round2(sum(list, (t) => num(t.totalCost)));
  const km = round2(sum(list, tripKm));
  return {
    [key]: label,
    trips: list.length,
    km,
    cost,
    avgTrip: list.length ? round2(cost / list.length) : null,
    perKm: km > 0 ? round2(cost / km) : null,
  };
}

const costGroupColumns = (first) => [
  first,
  { key: 'trips', label: 'Trips', type: 'int' },
  { key: 'km', label: 'Distance (km)', type: 'km' },
  { key: 'cost', label: 'Cost (LKR)', type: 'money' },
  { key: 'avgTrip', label: 'Avg per trip (LKR)', type: 'money' },
  { key: 'perKm', label: 'Cost per km (LKR)', type: 'money' },
];

export function buildCost(trips, mode) {
  const completed = trips.filter((t) => t.status === 'completed');
  const costed = completed.filter(hasCost);
  const total = costRow('Total', 'name', costed);
  const uncosted = completed.length - costed.length;

  // Estimate vs final only where both exist, so the variance compares like with like.
  const both = costed.filter((t) => t.estimatedCost != null);
  const estimated = round2(sum(both, (t) => num(t.estimatedCost)));
  const variance = round2(sum(both, (t) => num(t.totalCost)) - estimated);

  const cards = [
    { label: 'Total cost', value: lkr(total.cost), hint: 'Completed trips' },
    { label: 'Completed trips', value: completed.length },
    { label: 'Avg per trip', value: total.avgTrip == null ? '—' : lkr(total.avgTrip) },
    { label: 'Distance costed', value: `${total.km.toLocaleString()} km` },
    {
      label: 'Final vs estimate',
      value: both.length ? `${variance > 0 ? '+' : ''}${lkr(variance)}` : '—',
      hint: both.length ? `${both.length} trip(s) with both figures` : 'No trips with both figures',
    },
    ...(uncosted ? [{ label: 'Completed, no cost', value: uncosted, hint: 'No vehicle or distance recorded' }] : []),
  ];

  const tripTable = {
    id: 'trips',
    title: 'Trips',
    columns: [
      { key: 'tripNumber', label: 'Trip #', type: 'text' },
      { key: 'date', label: 'Date', type: 'text' },
      { key: 'customer', label: 'Customer', type: 'text' },
      { key: 'vehicle', label: 'Vehicle', type: 'text' },
      { key: 'driver', label: 'Driver', type: 'text' },
      { key: 'km', label: 'Distance (km)', type: 'km' },
      { key: 'rate', label: 'Rate (LKR/km)', type: 'money' },
      { key: 'estimated', label: 'Estimated (LKR)', type: 'money' },
      { key: 'cost', label: 'Final cost (LKR)', type: 'money' },
      { key: 'variance', label: 'Final − Estimate (LKR)', type: 'money' },
      { key: 'basis', label: 'Basis', type: 'text' },
    ],
    rows: completed.map((t) => ({
      tripNumber: t.tripNumber,
      date: dayOf(t),
      customer: customerName(t),
      vehicle: vehicleName(t),
      driver: driverName(t),
      km: hasCost(t) ? tripKm(t) : null,
      rate: t.costPerKm != null ? num(t.costPerKm) : null,
      estimated: t.estimatedCost != null ? num(t.estimatedCost) : null,
      cost: hasCost(t) ? num(t.totalCost) : null,
      variance: hasCost(t) && t.estimatedCost != null ? round2(num(t.totalCost) - num(t.estimatedCost)) : null,
      basis: t.costBasis === 'odometer' ? 'Odometer' : t.costBasis === 'actual' ? 'Actual mileage' : '',
    })),
    totals: { tripNumber: 'Total', date: '', customer: '', vehicle: '', driver: '', km: total.km, rate: null, estimated, cost: total.cost, variance: both.length ? variance : null, basis: '' },
  };

  if (mode === 'daily') return { cards, tables: [tripTable] };

  const group = (id, title, label, nameOf) => ({
    id,
    title,
    columns: costGroupColumns({ key: 'name', label, type: 'text' }),
    rows: [...groupBy(costed, nameOf)].map(([n, list]) => costRow(n, 'name', list)).sort((a, b) => b.cost - a.cost),
    totals: total,
  });

  const byDay = {
    id: 'by-day',
    title: 'By day',
    columns: costGroupColumns({ key: 'name', label: 'Date', type: 'text' }),
    rows: [...groupBy(costed, dayOf)].sort(([a], [b]) => a.localeCompare(b)).map(([d, list]) => costRow(d, 'name', list)),
    totals: total,
  };

  return {
    cards,
    tables: [
      byDay,
      group('by-vehicle', 'By vehicle', 'Vehicle', vehicleName),
      group('by-customer', 'By customer', 'Customer', customerName),
      group('by-driver', 'By driver', 'Driver', driverName),
      tripTable,
    ],
  };
}

export function buildReport(id, trips, mode) {
  switch (id) {
    case 'cost':
      return buildCost(trips, mode);
    case 'delivery':
      return buildDelivery(trips, mode);
    case 'distance':
      return buildDistance(trips, mode);
    case 'drivers':
      return buildDrivers(trips, mode);
    case 'trips':
    default:
      return buildTripSummary(trips, mode);
  }
}

// ---- formatting (shared by the screen and the Excel export) -----------------
export function formatMinutes(min) {
  if (min == null) return '—';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${pad(m)}m` : `${m}m`;
}

export function formatValue(type, value) {
  if (value == null || value === '') return type === 'text' ? '' : '—';
  switch (type) {
    case 'int':
      return Number(value).toLocaleString();
    case 'km':
    case 'money':
      return Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'pct':
      return `${value}%`;
    case 'duration':
      return formatMinutes(value);
    case 'status':
      return String(value).replace(/_/g, ' ');
    default:
      return String(value);
  }
}
