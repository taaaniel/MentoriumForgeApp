/**
 * Browser stub for `node:async_hooks`. expo-font's web build imports
 * AsyncLocalStorage for server rendering only and never calls it in the browser.
 */
export class AsyncLocalStorage<T> {
  getStore(): T | undefined {
    return undefined;
  }

  run<R>(_store: T, callback: () => R): R {
    return callback();
  }
}
