export type StorageItemValue = string | number | boolean | null;

export abstract class StorageBase {
  protected retrieve<Fallback extends StorageItemValue>(
    raw: string | null,
    fallback: Fallback
  ): Fallback | null {
    if (raw === null || raw === undefined) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  protected warn(op: string, key: string, e: unknown) {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.warn(`[storage] ${op} failed for "${key}"`, e);
    }
  }
}

// Compile-time helper used by the concrete implementation to guard against
// accidentally adding methods that aren't declared here first.
export type AssertNoExtras<T extends never> = T;
