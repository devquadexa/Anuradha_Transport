const { estimate, finalize, odometerDistanceKm, costOf } = require('../../src/application/use-cases/trips/tripCost');

describe('tripCost', () => {
  describe('estimate', () => {
    it('sums expected mileage and multiplies by the rate', () => {
      const stops = [{ expectedMileage: 40.5 }, { expectedMileage: '60' }];
      expect(estimate(150, stops)).toEqual({ estimatedDistanceKm: 100.5, estimatedCost: 15075 });
    });

    it('returns nulls when no stop has an expected distance (unknown is not 0 km)', () => {
      expect(estimate(150, [{ expectedMileage: null }, {}])).toEqual({ estimatedDistanceKm: null, estimatedCost: null });
    });

    it('has a distance but no cost when the trip has no vehicle rate', () => {
      expect(estimate(null, [{ expectedMileage: 10 }])).toEqual({ estimatedDistanceKm: 10, estimatedCost: null });
    });

    it('rounds the cost to 2 decimals', () => {
      expect(costOf(33.33, 3)).toBe(99.99);
      expect(costOf(0.1, 0.2)).toBe(0.02);
    });
  });

  describe('odometerDistanceKm', () => {
    const stops = [
      { sequenceNo: 2, odometerReading: 50060 },
      { sequenceNo: 1, odometerReading: 50000 },
    ];

    it('is the final reading minus the reading before the first stop (by sequence, not array order)', () => {
      expect(odometerDistanceKm(stops, 50130)).toBe(130);
    });

    it.each([
      ['no final reading', stops, null],
      ['no stop readings', [{ sequenceNo: 1 }], 50130],
      ['final below start (typo)', stops, 49000],
    ])('is null with %s', (_label, s, final) => {
      expect(odometerDistanceKm(s, final)).toBeNull();
    });
  });

  describe('finalize', () => {
    const stops = [
      { sequenceNo: 1, driverMileage: 45, odometerReading: 1000 },
      { sequenceNo: 2, driverMileage: 70, odometerReading: 1050 },
    ];
    // actual = 115 km, odometer = 1130 - 1000 = 130 km, rate 100/km

    it('stores both costs and uses the chosen official basis', () => {
      expect(finalize(100, stops, 1130, 'actual')).toEqual({
        actualDistanceKm: 115,
        actualCost: 11500,
        odometerDistanceKm: 130,
        odometerCost: 13000,
        totalCost: 11500,
        costBasis: 'actual',
      });
    });

    it('uses the odometer cost when that is the official basis', () => {
      const r = finalize(100, stops, 1130, 'odometer');
      expect(r.totalCost).toBe(13000);
      expect(r.costBasis).toBe('odometer');
    });

    it('falls back to the other basis, and records which one was applied', () => {
      const r = finalize(100, stops, null, 'odometer'); // no final reading
      expect(r.odometerCost).toBeNull();
      expect(r.totalCost).toBe(11500);
      expect(r.costBasis).toBe('actual');
    });

    it('has no total when the trip has no rate', () => {
      expect(finalize(null, stops, 1130)).toMatchObject({ actualCost: null, odometerCost: null, totalCost: null, costBasis: null });
    });
  });
});
