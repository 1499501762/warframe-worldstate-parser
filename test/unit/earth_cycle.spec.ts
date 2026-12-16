import * as chai from 'chai';

import { EarthCycle } from '@/models';

const expect = chai.expect;

describe('EarthCycle', () => {
  describe('#constructor()', () => {
    it('should not throw when called with valid deps', () => {
      expect(() => {
        new EarthCycle();
      }).to.not.throw();
    });
  });
  describe('#getExpired()', () => {
    it('should never be true', () => {
      const cycle = new EarthCycle();
      expect(cycle.expired).to.be.false;
    });
  });
  describe('clock injection', () => {
    it('should compute the cycle from the injected clock', () => {
      const now = () => Date.parse('2026-01-01T00:00:00Z');
      const cycle = new EarthCycle(now);
      expect(cycle.state).to.equal('day');
      expect(cycle.isDay).to.equal(true);
      expect(cycle.expiry?.toISOString()).to.equal('2026-01-01T04:00:00.000Z');
      expect(cycle.expired).to.equal(false);
    });
  });
});
