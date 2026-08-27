// Web fallback storage — localStorage backs both namespaces (no Keychain on web).
import { AssertNoExtras, StorageBase, StorageItemValue } from "./storage-base";

export class Storage extends StorageBase {
  async getItem<Fallback extends StorageItemValue>(key: string, fallback: Fallback): Promise<Fallback | null> {
    try {
      const raw = window.localStorage.getItem(key);
      return this.retrieve(raw, fallback);
    } catch (e) {
      this.warn("getItem", key, e);
      return fallback;
    }
  }
  async setItem<Value extends StorageItemValue>(key: string, value: Value): Promise<boolean> {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      this.warn("setItem", key, e);
      return false;
    }
  }
  async removeItem(key: string): Promise<boolean> {
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch (e) {
      this.warn("removeItem", key, e);
      return false;
    }
  }
  async secureGet<Fallback extends StorageItemValue>(key: string, fallback: Fallback): Promise<Fallback | null> {
    return this.getItem(key, fallback);
  }
  async secureSet<Value extends StorageItemValue>(key: string, value: Value): Promise<boolean> {
    return this.setItem(key, value);
  }
  async secureRemove(key: string): Promise<boolean> {
    return this.removeItem(key);
  }
}

export const storage = new Storage();
type _NoExtras = AssertNoExtras<Exclude<keyof Storage, keyof StorageBase>>;
