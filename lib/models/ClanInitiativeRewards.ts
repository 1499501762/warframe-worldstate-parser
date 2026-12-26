import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import {
  languageString,
  lastResourceName,
  weeklyReset,
} from 'warframe-worldstate-data/utilities';

import type { Dependency } from '../supporting';
import { type BaseContentObject, WorldStateObject } from './WorldStateObject';

export interface VaultBonusReward {
  RewardClaimed?: boolean;
  PointThreshold?: number;
  ItemCount?: number;
  Reward?: string;
  mRewardClaimed?: boolean;
  mPointThreshold?: number;
  mItemCount?: number;
  mReward?: string;
}

export interface WeeklyVaultBonusReward extends BaseContentObject {
  WeekCount?: number;
  BonusRegion?: string;
  Rewards?: VaultBonusReward[];
  mWeekCount?: number;
  mBonusRegion?: string;
  mRewards?: VaultBonusReward[];
}

export class ClanReward {
  /**
   * Reward uniqueName
   */
  @IsString()
  uniqueName: string;

  /**
   * Reward name localized
   */
  @IsString()
  reward: string;

  /**
   * Short reward name from the uniqueName (English/internally keyed)
   */
  @IsOptional()
  @IsString()
  rewardKey?: string;

  /**
   * Bundle size for the given reward
   */
  @IsNumber()
  count: number;

  /**
   * Points required to earn reward
   */
  @IsNumber()
  pointsRequired: number;

  /**
   * Whether or not this reward has already been claimed
   */
  @IsBoolean()
  isClaimed: boolean;

  constructor(
    reward: VaultBonusReward,
    { locale = 'en' }: Dependency = { locale: 'en' }
  ) {
    const uniqueName = reward.Reward ?? reward.mReward ?? '';
    this.uniqueName = uniqueName;
    this.reward = languageString(uniqueName, locale);
    this.rewardKey = lastResourceName(uniqueName);
    this.count = reward.ItemCount ?? reward.mItemCount ?? 0;
    this.isClaimed = reward.RewardClaimed ?? reward.mRewardClaimed ?? false;
    this.pointsRequired = reward.PointThreshold ?? reward.mPointThreshold ?? 0;
  }

  rewardString(): string {
    return `${this.count}x ${this.reward}`;
  }
}

export class ClanInitiativeRewards extends WorldStateObject {
  /**
   * Current week number since release
   */
  @IsNumber()
  week: number;

  /**
   * Region or planet where resources are doubled
   */
  @IsString()
  bonusRegion: string;

  /**
   * Region uniqueName
   */
  @IsString()
  regionUniqueName: string;

  /**
   * Short region name from regionUniqueName (English/internally keyed)
   */
  @IsOptional()
  @IsString()
  regionKey?: string;

  /**
   * Rewards earned at each point threshold, sorted by points required
   */
  @ValidateNested({ each: true })
  @Type(() => ClanReward)
  rewards: ClanReward[];

  /**
   * Raw rewards as sent by the worldstate
   * @deprecated use rewards
   */
  @IsArray()
  rewwards: VaultBonusReward[];

  constructor(
    data: WeeklyVaultBonusReward,
    { locale = 'en' }: Dependency = { locale: 'en' }
  ) {
    super(data);
    ({ activation: this.activation, expiry: this.expiry } = weeklyReset());

    this.week = data.WeekCount ?? data.mWeekCount ?? 0;

    const region = data.BonusRegion ?? data.mBonusRegion ?? '';
    this.bonusRegion = languageString(region, locale);
    this.regionUniqueName = region;
    this.regionKey = lastResourceName(region);

    const rawRewards = data.Rewards ?? data.mRewards ?? [];
    this.rewards = rawRewards
      .map((reward) => new ClanReward(reward, { locale }))
      .sort((a, b) => a.pointsRequired - b.pointsRequired);
    this.rewwards = rawRewards;
  }
}
