import * as chai from 'chai';
import sinon, { type SinonSpy } from 'sinon';
import sinonChai from 'sinon-chai';

import { type BaseContentObject, WorldStateObject } from '@/models';

import { type InitialWorldState, parseArray, WorldState } from '@/WorldState';

chai.use(sinonChai);

const { expect } = chai;

describe('WorldState', () => {
  describe('#constructor()', () => {
    it('requires one string argument', () => {
      expect(() => {
        new WorldState(undefined as unknown as InitialWorldState);
      }).to.throw(TypeError);
    });
    it('requires valid JSON', () => {
      expect(() => {
        new WorldState(JSON.parse('{'));
      }).to.throw(SyntaxError);
    });
    it('requires a valid WorldState', () => {
      expect(() => {
        new WorldState({} as unknown as InitialWorldState);
      }).to.throw(TypeError);
    });
  });
  describe('parseArray()', () => {
    it('uses the provided class to parse each element of the array', () => {
      const spy: SinonSpy = sinon.spy();
      const testArray = ['test'];

      // @ts-expect-error kinda annoying, but no good way to give it a proper type here
      parseArray(spy, testArray, { locale: 'en' });
      expect(spy).to.have.been.calledWithNew;
      expect(spy).to.have.been.calledWith(testArray[0]);
    });
  });
});

describe('WorldState extensions', () => {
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

  it('applies custom extensions and exposes the raw payload', () => {
    const raw = { ...minimalRaw };
    const worldState = new WorldState(raw as unknown as InitialWorldState, {
      locale: 'en',
      logger: { debug: () => {} },
      extensions: [
        {
          key: 'custom',
          parse: (data) => `${String(data.BuildLabel)}!`,
        },
      ],
    });

    expect((worldState as unknown as Record<string, unknown>).custom).to.equal(
      'test-build!'
    );
    expect(worldState.raw).to.equal(raw);
    expect(Object.keys(worldState)).to.not.include('raw');
  });

  it('ignores malformed extensions', () => {
    const worldState = new WorldState(
      { ...minimalRaw } as unknown as InitialWorldState,
      {
        locale: 'en',
        logger: { debug: () => {} },
        extensions: [
          { key: '', parse: () => 1 },
          {
            key: 'skipped',
            parse: undefined as unknown as () => number,
          },
        ],
      }
    );

    expect((worldState as unknown as Record<string, unknown>).skipped).to.be
      .undefined;
  });

  it('should accept a parsed object in build', async () => {
    const worldState = await WorldState.build(
      { ...minimalRaw } as unknown as InitialWorldState,
      { locale: 'en', logger: { debug: () => {} }, skipJobLookups: true }
    );
    expect(worldState.buildLabel).to.equal('test-build');
  });

  it('should ignore news entries without messages', () => {
    expect(
      () =>
        new WorldState(
          { ...minimalRaw, Events: [{}] } as unknown as InitialWorldState,
          { locale: 'en', logger: { debug: () => {} } }
        )
    ).to.not.throw();
  });

  it('should expose all weekly vault bonus reward weeks sorted by week', () => {
    const worldState = new WorldState(
      {
        ...minimalRaw,
        WeeklyVaultBonusRewards: [
          {
            WeekCount: 12,
            BonusRegion: '/Lotus/Language/Locations/Mercury',
            Rewards: [],
          },
          {
            WeekCount: 11,
            BonusRegion: '/Lotus/Language/Locations/Eris',
            Rewards: [],
          },
        ],
      } as unknown as InitialWorldState,
      { locale: 'en', logger: { debug: () => {} } }
    );

    expect(
      worldState.weeklyVaultBonusRewards?.map((week) => week.week)
    ).to.deep.equal([11, 12]);
    expect(worldState.clanWeeklyInitiative?.week).to.equal(11);
    expect(worldState.weeklyVaultBonusRewards?.[0].rewards).to.deep.equal([]);
  });
});

describe('WorldStateObject', () => {
  describe('#constructor()', () => {
    it('requires some data', () => {
      expect(() => {
        new WorldStateObject(undefined as unknown as BaseContentObject);
      }).to.throw();
    });
  });

  it('should make the end string correctly', () => {
    const mock = {
      _id: { $id: 'testID' },
      Activation: {
        $date: {
          $numberLong: '1586372400000',
        },
      },
      Expiry: {
        $date: {
          $numberLong: '1586977200000',
        },
      },
    };

    const wso = new WorldStateObject(mock);
    expect(wso.endString).to.exist;
  });

  it('should honor _id.$id', () => {
    const mock = {
      _id: { $id: 'testID' },
    };

    const wso = new WorldStateObject(mock);
    expect(wso.id).to.equal('testID');
  });
});
