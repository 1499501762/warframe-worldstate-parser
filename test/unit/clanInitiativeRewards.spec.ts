import * as chai from 'chai';

import { ClanInitiativeRewards, type WeeklyVaultBonusReward } from '@/models';
import WeeklyVaultBonusRewards from '@/data/WeeklyVaultBonusRewards.json' with {
  type: 'json',
};

const { expect } = chai;

describe('ClanInitiativeRewards', function () {
  describe('#constructor()', function () {
    it('should throw TypeError when called with no argument or an invalid argument', function () {
      expect(() => {
        new ClanInitiativeRewards(
          undefined as unknown as WeeklyVaultBonusReward
        );
      }).to.throw(TypeError);
      expect(() => {
        new ClanInitiativeRewards({} as WeeklyVaultBonusReward);
      }).to.throw(TypeError);
    });

    it('should successfully build alert objects when called with real data', () => {
      for (const vaultRewards of WeeklyVaultBonusRewards) {
        expect(() => {
          new ClanInitiativeRewards(vaultRewards, { locale: 'en' });
        }).to.not.throw(TypeError);
      }
    });

    it('parses the weekly rewards from real data', () => {
      const vaultRewards = WeeklyVaultBonusRewards[0];
      const parsed = new ClanInitiativeRewards(vaultRewards, {
        locale: 'en',
      });

      expect(parsed.week).to.equal(vaultRewards.WeekCount);
      expect(parsed.regionUniqueName).to.equal(vaultRewards.BonusRegion);
      expect(parsed.regionKey).to.equal('DeepSpace');
      expect(parsed.rewwards).to.equal(vaultRewards.Rewards);
      expect(parsed.rewards).to.have.length(4);
      expect(
        parsed.rewards.map((reward) => reward.pointsRequired)
      ).to.deep.equal([500, 1000, 1500, 2000]);
      expect(parsed.rewards[0]).to.include({
        uniqueName:
          '/Lotus/StoreItems/Types/Restoratives/SyndicateTeamEnergyTotem',
        rewardKey: 'SyndicateTeamEnergyTotem',
        count: 50,
        pointsRequired: 500,
        isClaimed: false,
      });
      expect(parsed.rewards[0].reward).to.be.a('string').and.not.equal('');
      expect(parsed.rewards[0].rewardString()).to.equal(
        `50x ${parsed.rewards[0].reward}`
      );
    });

    it('supports m-prefixed fields and sorts rewards by threshold', () => {
      const parsed = new ClanInitiativeRewards(
        {
          mWeekCount: 7,
          mBonusRegion: '/Lotus/Language/Locations/Eris',
          mRewards: [
            {
              mPointThreshold: 2000,
              mItemCount: 1,
              mReward: '/Lotus/StoreItems/Types/Items/MiscItems/Forma',
              mRewardClaimed: true,
            },
            {
              mPointThreshold: 500,
              mItemCount: 12,
              mReward: '/Lotus/StoreItems/Types/Items/MiscItems/NeuralSensor',
              mRewardClaimed: false,
            },
          ],
        },
        { locale: 'en' }
      );

      expect(parsed.week).to.equal(7);
      expect(parsed.regionKey).to.equal('Eris');
      expect(
        parsed.rewards.map((reward) => reward.pointsRequired)
      ).to.deep.equal([500, 2000]);
      expect(parsed.rewards[0].rewardKey).to.equal('NeuralSensor');
      expect(parsed.rewards[0].isClaimed).to.equal(false);
      expect(parsed.rewards[1].rewardKey).to.equal('Forma');
      expect(parsed.rewards[1].isClaimed).to.equal(true);
    });

    it('tolerates a missing rewards or region field', () => {
      const parsed = new ClanInitiativeRewards(
        { WeekCount: 1 },
        { locale: 'en' }
      );
      expect(parsed.week).to.equal(1);
      expect(parsed.regionKey).to.equal('');
      expect(parsed.rewards).to.deep.equal([]);
      expect(parsed.rewwards).to.deep.equal([]);
    });
  });
});
