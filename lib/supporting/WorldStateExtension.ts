import type { Dependency } from './Dependency';

/**
 * A custom parser applied after the built-in worldstate parsing.
 */
export interface WorldStateExtension<T = unknown> {
  /**
   * Property name to assign the parsed value to on the WorldState object
   */
  key: string;

  /**
   * Parses the raw worldstate payload
   */
  parse: (data: Record<string, unknown>, deps: Dependency) => T;
}
