import { createHash } from 'node:crypto';

import { IsBoolean, IsString } from 'class-validator';
import { fromNow, timeDeltaToString } from 'warframe-worldstate-data/utilities';

import { WorldStateObject } from './WorldStateObject';

/**
 * Get the current Midrath cycle time
 */
function getCurrentMidrathCycle(now: () => number = Date.now) {
  const dayDuration = 32 * 60 * 1000; // 32 minutes in milliseconds
  const nightDuration = 16 * 60 * 1000; // 16 minutes in milliseconds
  const totalDuration = dayDuration + nightDuration;

  const refPoint = Date.parse('2025-08-07T16:05:29Z');
  const nowMs = now();
  const elapsedInCycle = (nowMs - refPoint) % totalDuration;
  const isDay = elapsedInCycle < dayDuration;

  let phase = {
    name: 'night',
    remaining: totalDuration - elapsedInCycle,
    duration: nightDuration,
  };

  if (isDay) {
    phase = {
      name: 'day',
      remaining: dayDuration - elapsedInCycle,
      duration: dayDuration,
    };
  }

  const activation = new Date(nowMs - (phase.duration - phase.remaining));
  const expiry = new Date(activation.getTime() + phase.duration);

  return {
    activation,
    expiry,
    state: phase.name,
    isDay,
  };
}

export class MidrathCycle extends WorldStateObject {
  #cycle: ReturnType<typeof getCurrentMidrathCycle>;

  /**
   * Clock used for time-based calculations
   */
  #now: () => number;

  /**
   * Whether it's day or not
   */
  @IsBoolean()
  isDay: boolean;

  /**
   * The current state
   */
  @IsString()
  state: string;

  constructor(now: () => number = Date.now) {
    super({ _id: { $oid: 'midrathCycle0' } });

    this.#now = now;
    this.#cycle = getCurrentMidrathCycle(now);

    this.activation = this.#cycle.activation;
    this.expiry = this.#cycle.expiry;
    this.isDay = this.#cycle.isDay;
    this.state = this.#cycle.state;

    this.id = createHash('md5')
      .update(JSON.stringify(this.expiry), 'utf8')
      .digest('hex');
  }

  /**
   * Get whether or not the event has expired
   */
  get expired(): boolean {
    return fromNow(this.expiry!, this.#now) < 0;
  }

  /**
   * The amount of time left as a string
   */
  get timeLeft(): string {
    return timeDeltaToString(fromNow(this.expiry!, this.#now));
  }
}
