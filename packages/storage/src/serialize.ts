/**
 * A keyed in-process mutex: operations sharing a key run one at a time, in call
 * order. Used to close read-modify-write races that the local-first model would
 * otherwise hit in a single long-running `serve` process — a flat-file append, a
 * manifest apply_edit, or a version-history id assignment that two concurrent
 * callers could interleave and lose a write through.
 *
 * ponytail: in-process only — fine because each app runs in one Node process.
 * If apps ever shard across processes, swap the Map for an advisory file lock.
 */
const tails = new Map<string, Promise<unknown>>();

/** Run `fn` once every earlier call for `key` has settled; returns `fn`'s result. */
export function runExclusive<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = tails.get(key) ?? Promise.resolve();
  const result = prev.then(() => fn());
  // The next waiter chains off a settle-only tail, so one failure never blocks it.
  const tail = result.then(
    () => undefined,
    () => undefined,
  );
  tails.set(key, tail);
  void tail.then(() => {
    if (tails.get(key) === tail) tails.delete(key); // drop idle keys so the map can't grow without bound
  });
  return result;
}
