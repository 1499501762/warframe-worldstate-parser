import * as chai from 'chai';

import {
  fetchVendorRotations,
  parseVendorRotation,
  type RawVendorRotation,
  VENDOR_ROTATION_BASE_URL,
  vendorRotationBatchAt,
  vendorRotationResetAt,
} from '@/supporting';

import { type InitialWorldState, WorldState } from '@/WorldState';

const expect = chai.expect;

const now = Date.UTC(2026, 11, 25, 10, 36, 53);

const tenetPayload: RawVendorRotation = {
  schema: 1,
  kind: 'rotation',
  generated_at: '2026-12-25T12:55:51Z',
  vendor: 'tenet',
  expiry_id: 'tenet:1798502400000',
  expires_at: '2026-12-29T00:00:00Z',
  expires_at_ms: Date.UTC(2026, 11, 29),
  expiry_validation: { status: 'valid' },
  item_count: 2,
  items: [
    {
      display_name: 'Tenet Ferrox',
      element: 'Heat',
      percent: 30.9722,
      percent_1dp: 31,
    },
    {
      display_name: 'Tenet Exec',
      element: 'Radiation',
      percent: 32.6534,
      percent_1dp: 32.7,
    },
  ],
};

const codaPayload: RawVendorRotation = {
  schema: 1,
  kind: 'rotation',
  generated_at: '2026-12-25T12:55:51Z',
  vendor: 'coda',
  expiry_id: 'coda:1798243200000',
  expires_at: '2026-12-26T00:00:00Z',
  expires_at_ms: Date.UTC(2026, 11, 26),
  expiry_validation: { status: 'valid' },
  item_count: 2,
  items: [
    {
      display_name: 'Coda Bubonico',
      element: 'Impact',
      percent: 56.3507,
      percent_1dp: 56.4,
    },
    {
      display_name: 'Coda Tysis',
      element: 'Magnetic',
      percent: 36.6566,
      percent_1dp: 36.7,
    },
  ],
};

const minimalRaw = {
  Time: 0,
  BuildLabel: 'test-build',
  Events: [],
  Goals: [],
  Alerts: [],
  Sorties: [],
  LiteSorties: [],
  SyndicateMissions: [],
  ActiveMissions: [],
  VoidStorms: [],
  GlobalUpgrades: [],
  FlashSales: [],
  Invasions: [],
  BadlandNodes: [],
  VoidTraders: [],
  DailyDeals: [],
  PVPChallengeInstances: [],
  PersistentEnemies: [],
  ProjectPct: [],
  PrimeVaultTraders: [],
  EndlessXpSchedule: [],
  KnownCalendarSeasons: [],
  Conquests: [],
  Descents: [],
  WeeklyVaultBonusRewards: [],
  Tmp: '{}',
};

describe('Vendor rotations', () => {
  describe('helpers', () => {
    it('calculates the next four-day rotation boundary', () => {
      expect(vendorRotationResetAt('tenet', now)).to.equal(
        Date.UTC(2026, 11, 29)
      );
      expect(vendorRotationResetAt('coda', now)).to.equal(
        Date.UTC(2026, 11, 26)
      );
    });

    it('alternates Coda batches on the four-day epoch', () => {
      expect(vendorRotationBatchAt(Date.UTC(2025, 2, 18))).to.equal('A');
      expect(vendorRotationBatchAt(Date.UTC(2025, 2, 22))).to.equal('B');
      expect(vendorRotationBatchAt(now)).to.equal('B');
      expect(vendorRotationBatchAt(Date.UTC(2026, 11, 26))).to.equal('A');
    });
  });

  describe('parseVendorRotation()', () => {
    it('maps Tenet offers and expiry metadata', () => {
      const rotation = parseVendorRotation(tenetPayload, 'tenet', now);
      expect(rotation).to.deep.equal({
        vendor: 'tenet',
        generatedAt: '2026-12-25T12:55:51Z',
        expiryId: 'tenet:1798502400000',
        expiresAt: '2026-12-29T00:00:00.000Z',
        expiresAtMs: Date.UTC(2026, 11, 29),
        expired: false,
        offers: [
          {
            name: 'Tenet Ferrox',
            element: 'Heat',
            bonus: 31,
            percent: 30.9722,
          },
          {
            name: 'Tenet Exec',
            element: 'Radiation',
            bonus: 32.7,
            percent: 32.6534,
          },
        ],
      });
      expect(rotation.batch).to.be.undefined;
    });

    it('derives the Coda batch from the expiry boundary', () => {
      const rotation = parseVendorRotation(codaPayload, 'coda', now);
      expect(rotation.batch).to.equal('B');
      expect(rotation.offers).to.have.length(2);
      expect(rotation.offers[0]).to.deep.equal({
        name: 'Coda Bubonico',
        element: 'Impact',
        bonus: 56.4,
        percent: 56.3507,
      });
      expect(rotation.expired).to.equal(false);
      expect(
        parseVendorRotation(codaPayload, 'coda', Date.UTC(2026, 11, 26)).expired
      ).to.equal(true);
    });

    it('rejects invalid payloads', () => {
      expect(() =>
        parseVendorRotation({ ...tenetPayload, schema: 2 }, 'tenet')
      ).to.throw(/Unexpected tenet vendor rotation payload/);
      expect(() =>
        parseVendorRotation({ ...tenetPayload, vendor: 'coda' }, 'tenet')
      ).to.throw(/Unexpected tenet vendor rotation payload/);
      expect(() =>
        parseVendorRotation(
          {
            ...tenetPayload,
            expires_at_ms: Date.UTC(2026, 11, 28),
          },
          'tenet'
        )
      ).to.throw(/does not match the four-day rotation cycle/);
      expect(() =>
        parseVendorRotation(
          {
            ...tenetPayload,
            expiry_validation: { status: 'invalid' },
          },
          'tenet'
        )
      ).to.throw(/Invalid tenet expiry validation/);
      expect(() =>
        parseVendorRotation(
          {
            ...tenetPayload,
            items: [
              {
                display_name: 'Tenet Ferrox',
                element: 'Glitter',
                percent: 31,
                percent_1dp: 31,
              },
            ],
            item_count: 1,
          },
          'tenet'
        )
      ).to.throw(/Unknown tenet element/);
      expect(() =>
        parseVendorRotation(
          {
            ...tenetPayload,
            items: [
              {
                display_name: 'Tenet Ferrox',
                element: 'Heat',
                percent: 131,
                percent_1dp: 131,
              },
            ],
            item_count: 1,
          },
          'tenet'
        )
      ).to.throw(/Invalid tenet valence bonus/);
      expect(() =>
        parseVendorRotation(
          {
            ...tenetPayload,
            items: [tenetPayload.items![0], tenetPayload.items![0]],
          },
          'tenet'
        )
      ).to.throw(/Invalid tenet weapon name/);
      expect(() =>
        parseVendorRotation({ ...tenetPayload, item_count: 3 }, 'tenet')
      ).to.throw(/Mismatched tenet item count/);
    });
  });

  describe('fetchVendorRotations()', () => {
    it('fetches both documents and maps them', async () => {
      const calls: string[] = [];
      const fetchImpl = async (url: string) => {
        calls.push(url);
        return {
          ok: true,
          status: 200,
          json: async () =>
            url.endsWith('/tenet.json') ? tenetPayload : codaPayload,
        };
      };
      const data = await fetchVendorRotations({
        fetch: fetchImpl,
        now: () => now,
      });
      expect(calls).to.deep.equal([
        `${VENDOR_ROTATION_BASE_URL}/tenet.json`,
        `${VENDOR_ROTATION_BASE_URL}/coda.json`,
      ]);
      expect(data.tenet.offers).to.have.length(2);
      expect(data.coda.batch).to.equal('B');
    });

    it('surfaces HTTP, non-JSON and request failures', async () => {
      const httpFailure = async () => ({
        ok: false,
        status: 503,
        json: async () => ({}),
      });
      await fetchVendorRotations({ fetch: httpFailure, now: () => now }).then(
        () => expect.fail('expected rejection'),
        (error: Error) => expect(error.message).to.match(/HTTP 503/)
      );

      const nonJson = async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new Error('bad json');
        },
      });
      await fetchVendorRotations({ fetch: nonJson, now: () => now }).then(
        () => expect.fail('expected rejection'),
        (error: Error) => expect(error.message).to.match(/non-JSON content/)
      );

      const requestFailure = async () => {
        throw new Error('offline');
      };
      await fetchVendorRotations({
        fetch: requestFailure,
        now: () => now,
      }).then(
        () => expect.fail('expected rejection'),
        (error: Error) => expect(error.message).to.match(/request failed/)
      );
    });
  });

  describe('WorldState integration', () => {
    it('attaches supplied rotations without fetching', () => {
      const vendorRotations = {
        tenet: parseVendorRotation(tenetPayload, 'tenet', now),
        coda: parseVendorRotation(codaPayload, 'coda', now),
      };
      const ws = new WorldState(minimalRaw as unknown as InitialWorldState, {
        locale: 'en',
        logger: { debug: () => {} },
        vendorRotations,
      });
      expect(ws.vendorRotations).to.equal(vendorRotations);
    });

    it('fetches rotations while building when requested', async () => {
      const fetchImpl = async (url: string) => ({
        ok: true,
        status: 200,
        json: async () =>
          url.endsWith('/tenet.json') ? tenetPayload : codaPayload,
      });
      const ws = await WorldState.build(
        minimalRaw as unknown as InitialWorldState,
        {
          locale: 'en',
          logger: { debug: () => {} },
          now: () => now,
          fetch: fetchImpl,
          fetchVendorRotations: true,
        }
      );
      expect(ws.vendorRotations?.tenet.expiresAt).to.equal(
        '2026-12-29T00:00:00.000Z'
      );
      expect(ws.vendorRotations?.coda.batch).to.equal('B');
    });

    it('logs fetch failures and leaves rotations undefined', async () => {
      const logs: string[] = [];
      const fetchImpl = async () => ({
        ok: false,
        status: 500,
        json: async () => ({}),
      });
      const ws = await WorldState.build(
        minimalRaw as unknown as InitialWorldState,
        {
          locale: 'en',
          logger: { debug: (message: string) => logs.push(message) },
          now: () => now,
          fetch: fetchImpl,
          fetchVendorRotations: true,
        }
      );
      expect(ws.vendorRotations).to.be.undefined;
      expect(logs.some((message) => message.includes('vendor rotations'))).to.be
        .true;
    });
  });
});
