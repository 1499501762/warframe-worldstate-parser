import type { Locale } from 'warframe-worldstate-data';
import type { SortieData } from 'warframe-worldstate-data/types';

import type { KuvaLogEntry } from './KuvaLogEntry';
import type { WorldStateExtension } from './WorldStateExtension';

/**
 * Minimal response shape used by optional external lookups.
 */
export interface DependencyFetchResponse {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

/**
 * Fetch implementation for optional external lookups.
 */
export type DependencyFetch = (url: string) => Promise<DependencyFetchResponse>;

/**
 * Dependency Object
 */
export interface Dependency {
  /**
   * Kuva data for parsing
   */
  kuvaData?: KuvaLogEntry[];

  /**
   * Locale to use for translations
   */
  locale: Locale;

  /**
   * Generic logger to use if needed
   */
  logger?: { debug: (message: string) => void };

  /**
   * Clock used for time-based calculations; defaults to Date.now
   */
  now?: () => number;

  /**
   * Fetch implementation used for optional external lookups.
   */
  fetch?: DependencyFetch;

  /**
   * Base URL for the drops API used for optional job-reward lookups.
   */
  apiBaseUrl?: string;

  /**
   * Skip optional external job-reward lookups while parsing.
   */
  skipJobLookups?: boolean;

  /**
   * Custom parsers applied after the built-in parsing.
   */
  extensions?: WorldStateExtension[];

  /**
   * Sentint Data for parsing
   */
  sentientData?: { start: number; end: number };

  /**
   * Sortie data for parsing
   */
  sortieData?: SortieData;

  /**
   * Character name for traders
   */
  character?: string;
}
