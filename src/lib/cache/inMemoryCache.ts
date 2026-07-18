/**
 * What this file does: Provides a tiny TTL cache used by the evaluator to avoid repeating expensive flag graph reads and deterministic decisions.
 * What calls it: src/services/evaluationService.ts.
 * What it calls: No project-local files.
 * One thing a junior engineer would likely get wrong: Caching forever and forgetting to invalidate after a publish, rollback, or kill-switch change.
 */
type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

export class InMemoryCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();

  get(key: string) {
    const entry = this.store.get(key);

    if (!entry) {
      return null;
    }

    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return null;
    }

    return entry.value;
  }

  set(key: string, value: T, ttlMs: number) {
    // ⚠️ SENIOR NOTE: TTL must stay short because this cache has no distributed invalidation and lives inside one app process.
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  invalidate(prefix?: string) {
    if (!prefix) {
      this.store.clear();
      return;
    }

    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }
}
