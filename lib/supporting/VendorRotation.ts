import type { DependencyFetch, DependencyFetchResponse } from './Dependency';
import { fetchProxy } from './FetchProxy';

/**
 * Length of one vendor store rotation.
 */
export const VENDOR_ROTATION_PERIOD_MS = 4 * 24 * 60 * 60 * 1000;

export type VendorRotationScope = 'tenet' | 'coda';

export type VendorRotationBatch = 'A' | 'B';

/**
 * Rotation epochs, both at 00:00 UTC.
 */
export const VENDOR_ROTATION_EPOCHS: Readonly<
  Record<VendorRotationScope, number>
> = Object.freeze({
  tenet: Date.UTC(2015, 11, 3),
  coda: Date.UTC(2025, 2, 18),
});

/**
 * The seven possible progenitor bonus elements.
 */
export const VENDOR_ROTATION_ELEMENTS = [
  'Impact',
  'Heat',
  'Cold',
  'Electricity',
  'Toxin',
  'Magnetic',
  'Radiation',
] as const;

export type VendorRotationElement = (typeof VENDOR_ROTATION_ELEMENTS)[number];

/**
 * Base URL of the vendor rotation JSON files.
 */
export const VENDOR_ROTATION_BASE_URL =
  'https://1499501762.github.io/warframe-vendor-rotation-public/api/vendor';

export interface RawVendorRotationItem {
  display_name?: string;
  element?: string;
  percent?: number;
  percent_1dp?: number;
}

export interface RawVendorRotation {
  schema?: number;
  kind?: string;
  generated_at?: string;
  vendor?: string;
  display_name?: string;
  expiry_id?: string;
  expires_at?: string;
  expires_at_ms?: number;
  expiry?: {
    id?: string;
    scope?: string;
    expires_at?: string;
    expires_at_ms?: number;
    status?: string;
  };
  expiry_validation?: {
    status?: string;
    checked_at?: string;
    checked_at_ms?: number;
    is_expired_at_generation?: boolean;
    checks?: Record<string, boolean>;
  };
  item_count?: number;
  items?: RawVendorRotationItem[];
}

export interface VendorRotationOffer {
  /**
   * English display name from the source
   */
  name: string;
  /**
   * Progenitor bonus element
   */
  element: VendorRotationElement;
  /**
   * Bonus percentage as shown by the source (one decimal place)
   */
  bonus: number;
  /**
   * Unrounded bonus percentage from the source
   */
  percent: number;
}

export interface VendorRotation {
  vendor: VendorRotationScope;
  /**
   * Generation timestamp from the source, when present
   */
  generatedAt?: string;
  /**
   * Deterministic expiry identifier from the source, when present
   */
  expiryId?: string;
  /**
   * Next rotation boundary
   */
  expiresAt: string;
  /**
   * Next rotation boundary in milliseconds
   */
  expiresAtMs: number;
  /**
   * Whether the rotation has expired relative to the parsing clock
   */
  expired: boolean;
  /**
   * Active Coda batch, for Coda rotations only
   */
  batch?: VendorRotationBatch;
  offers: VendorRotationOffer[];
}

export interface VendorRotationData {
  tenet: VendorRotation;
  coda: VendorRotation;
}

export interface FetchVendorRotationOptions {
  /**
   * Fetch implementation to use
   */
  fetch?: DependencyFetch;
  /**
   * Base URL that serves `<scope>.json`
   */
  baseUrl?: string;
  /**
   * Clock used to compute expiry/expired state
   */
  now?: () => number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const finiteNumber = (value: unknown): number | undefined => {
  const number = typeof value === 'number' ? value : Number.NaN;
  return Number.isFinite(number) ? number : undefined;
};

/**
 * Next 00:00 UTC rotation boundary strictly after the supplied time.
 */
export function vendorRotationResetAt(
  scope: VendorRotationScope,
  now: number = Date.now()
): number {
  const timestamp = Number(now);
  if (!Number.isFinite(timestamp)) {
    throw new TypeError('A finite timestamp is required');
  }
  const epoch = VENDOR_ROTATION_EPOCHS[scope];
  if (epoch === undefined) {
    throw new RangeError(`Unknown vendor rotation scope: ${scope}`);
  }
  return (
    epoch +
    (Math.floor((timestamp - epoch) / VENDOR_ROTATION_PERIOD_MS) + 1) *
      VENDOR_ROTATION_PERIOD_MS
  );
}

/**
 * Coda batches alternate every four days from the Coda rotation epoch.
 */
export function vendorRotationBatchAt(
  now: number = Date.now()
): VendorRotationBatch {
  const timestamp = Number(now);
  if (!Number.isFinite(timestamp)) {
    throw new TypeError('A finite timestamp is required');
  }
  const epoch = VENDOR_ROTATION_EPOCHS.coda;
  const loop = 2 * VENDOR_ROTATION_PERIOD_MS;
  const phase = (((timestamp - epoch) % loop) + loop) % loop;
  return phase < VENDOR_ROTATION_PERIOD_MS ? 'A' : 'B';
}

function parseOffers(
  items: unknown,
  scope: VendorRotationScope
): VendorRotationOffer[] {
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    throw new Error(
      `Unexpected ${scope} weapon count: ${Array.isArray(items) ? items.length : 0}`
    );
  }
  const names = new Set<string>();
  return items.map((item) => {
    if (!isRecord(item)) {
      throw new Error(`Invalid ${scope} vendor offer`);
    }
    const name =
      typeof item.display_name === 'string' ? item.display_name.trim() : '';
    if (!name || names.has(name)) {
      throw new Error(`Invalid ${scope} weapon name: ${name}`);
    }
    names.add(name);
    const element = item.element;
    if (
      typeof element !== 'string' ||
      !VENDOR_ROTATION_ELEMENTS.includes(element as VendorRotationElement)
    ) {
      throw new Error(`Unknown ${scope} element: ${String(element)}`);
    }
    const percent = finiteNumber(item.percent);
    const oneDecimal = finiteNumber(item.percent_1dp);
    const bonus =
      oneDecimal ??
      (percent === undefined ? undefined : Math.round(percent * 10) / 10);
    if (
      percent === undefined ||
      bonus === undefined ||
      percent <= 0 ||
      percent > 100 ||
      bonus <= 0 ||
      bonus > 100
    ) {
      throw new Error(`Invalid ${scope} valence bonus: ${percent}`);
    }
    return {
      name,
      element: element as VendorRotationElement,
      bonus,
      percent,
    };
  });
}

/**
 * Parse and validate one vendor rotation document.
 */
export function parseVendorRotation(
  payload: unknown,
  scope: VendorRotationScope,
  now: number = Date.now()
): VendorRotation {
  if (!isRecord(payload)) {
    throw new Error(`Invalid ${scope} vendor rotation payload`);
  }
  if (
    Number(payload.schema) !== 1 ||
    payload.kind !== 'rotation' ||
    payload.vendor !== scope
  ) {
    throw new Error(`Unexpected ${scope} vendor rotation payload`);
  }
  const expiry = isRecord(payload.expiry) ? payload.expiry : undefined;
  const expiresAtMs =
    finiteNumber(payload.expires_at_ms) ?? finiteNumber(expiry?.expires_at_ms);
  if (expiresAtMs === undefined) {
    throw new Error(`Missing ${scope} vendor rotation expiry time`);
  }
  if (vendorRotationResetAt(scope, expiresAtMs - 1) !== expiresAtMs) {
    throw new Error(
      `${scope} expiry does not match the four-day rotation cycle`
    );
  }
  const validation = isRecord(payload.expiry_validation)
    ? payload.expiry_validation
    : undefined;
  if (typeof validation?.status === 'string' && validation.status !== 'valid') {
    throw new Error(`Invalid ${scope} expiry validation: ${validation.status}`);
  }
  const offers = parseOffers(payload.items, scope);
  if (
    payload.item_count !== undefined &&
    Number(payload.item_count) !== offers.length
  ) {
    throw new Error(`Mismatched ${scope} item count`);
  }
  const rotation: VendorRotation = {
    vendor: scope,
    generatedAt:
      typeof payload.generated_at === 'string'
        ? payload.generated_at
        : undefined,
    expiryId:
      typeof payload.expiry_id === 'string'
        ? payload.expiry_id
        : typeof expiry?.id === 'string'
          ? expiry.id
          : undefined,
    expiresAt: new Date(expiresAtMs).toISOString(),
    expiresAtMs,
    expired: Number(now) >= expiresAtMs,
    offers,
  };
  if (scope === 'coda') {
    rotation.batch = vendorRotationBatchAt(expiresAtMs - 1);
  }
  return rotation;
}

async function fetchVendorRotation(
  scope: VendorRotationScope,
  {
    fetch: fetcher = fetchProxy,
    baseUrl = VENDOR_ROTATION_BASE_URL,
    now = Date.now,
  }: FetchVendorRotationOptions = {}
): Promise<VendorRotation> {
  const url = `${baseUrl.replace(/\/+$/, '')}/${scope}.json`;
  let response: DependencyFetchResponse;
  try {
    response = await fetcher(url);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Vendor ${scope} rotation request failed: ${message}`);
  }
  if (!response?.ok) {
    throw new Error(
      `Vendor ${scope} rotation returned HTTP ${response?.status}`
    );
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Vendor ${scope} rotation returned non-JSON content`);
  }
  return parseVendorRotation(payload, scope, now());
}

/**
 * Fetch the Tenet and Coda vendor rotations.
 */
export async function fetchVendorRotations(
  options: FetchVendorRotationOptions = {}
): Promise<VendorRotationData> {
  const [tenet, coda] = await Promise.all([
    fetchVendorRotation('tenet', options),
    fetchVendorRotation('coda', options),
  ]);
  return { tenet, coda };
}
