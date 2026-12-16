import * as chai from 'chai';

import { Fissure, type RawFissure } from '@/models';

const expect = chai.expect;

describe('Fissure', () => {
  describe('#constructor()', () => {
    it('should throw TypeError when called with no arguments or an invalid argument', () => {
      expect(() => {
        new Fissure(undefined as unknown as RawFissure);
      }).to.throw(TypeError);
      expect(() => {
        new Fissure({} as unknown as RawFissure);
      }).to.throw(TypeError);
    });
  });

  describe('#region', () => {
    const base = {
      _id: { $id: 'fissure-test' },
      Node: 'SolNode20',
      MissionType: 'MT_EXTERMINATION',
      Modifier: 'VoidT1',
      Activation: { $date: { $numberLong: '1767225600000' } },
      Expiry: { $date: { $numberLong: '1767229200000' } },
    };

    it('should expose the region, Tau flag and seed', () => {
      const fissure = new Fissure(
        { ...base, Region: 27, Seed: 123 } as RawFissure,
        { locale: 'en' }
      );
      expect(fissure.region).to.equal(27);
      expect(fissure.isTau).to.equal(true);
      expect(fissure.seed).to.equal(123);
    });

    it('should default the Tau flag to false without a region', () => {
      const fissure = new Fissure(base as unknown as RawFissure, {
        locale: 'en',
      });
      expect(fissure.region).to.be.undefined;
      expect(fissure.isTau).to.equal(false);
      expect(fissure.seed).to.be.undefined;
    });

    it('should parse void storm entries without mission type or modifier', () => {
      const storm = new Fissure(
        {
          _id: { $id: 'storm-test' },
          Node: 'SolNode20',
          ActiveMissionTier: 'VoidT5',
          Activation: { $date: { $numberLong: '1767225600000' } },
          Expiry: { $date: { $numberLong: '1767229200000' } },
        } as unknown as RawFissure,
        { locale: 'en' }
      );
      expect(storm.isStorm).to.equal(true);
      expect(storm.region).to.be.undefined;
      expect(storm.isTau).to.equal(false);
    });
  });
});
