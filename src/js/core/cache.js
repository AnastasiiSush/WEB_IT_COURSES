import { storage } from "./utils.js";

/**
 * Two-level request cache: in-memory Map (fast, per page load) backed by
 * localStorage (survives navigation between pages). Entries expire after `ttl`.
 */
export class RequestCache {
  constructor({ ttl = 60_000, namespace = "sits:cache:" } = {}) {
    this.ttl = ttl;
    this.namespace = namespace;
    this.memory = new Map();
  }

  isFresh(entry) {
    return Boolean(entry) && Date.now() - entry.savedAt < this.ttl;
  }

  get(key) {
    const memoryEntry = this.memory.get(key);
    if (this.isFresh(memoryEntry)) {
      return memoryEntry.value;
    }

    const storedEntry = storage.get(this.namespace + key);
    if (this.isFresh(storedEntry)) {
      this.memory.set(key, storedEntry);
      return storedEntry.value;
    }

    this.delete(key);
    return undefined;
  }

  set(key, value) {
    const entry = { value, savedAt: Date.now() };
    this.memory.set(key, entry);
    storage.set(this.namespace + key, entry);
  }

  delete(key) {
    this.memory.delete(key);
    storage.remove(this.namespace + key);
  }

  /** Drops every entry whose key starts with `prefix` (e.g. after a write). */
  invalidate(prefix = "") {
    [...this.memory.keys()].filter((key) => key.startsWith(prefix)).forEach((key) => this.memory.delete(key));
    storage
      .keys()
      .filter((key) => key.startsWith(this.namespace + prefix))
      .forEach((key) => storage.remove(key));
  }
}

export const requestCache = new RequestCache();
