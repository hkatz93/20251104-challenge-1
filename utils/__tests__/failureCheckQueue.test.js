const failureCheckQueue = require('../failureCheckQueue.js');

describe('FailureCheckQueue', () => {
  beforeEach(() => {
    failureCheckQueue.reset(); // reset before each test
  });

  test('addCheck() should add an entry and return a timestamp', () => {
    const input = { action: 'test' };
    const timestamp = failureCheckQueue.addCheck(input);

    expect(typeof timestamp).toBe('number');
    expect(failureCheckQueue.lastAttemptTime()).toBe(timestamp);
    expect(failureCheckQueue.checks.get(timestamp)).toEqual(input);
  });

  test('lastCheckTime() returns last added timestamp', () => {
    failureCheckQueue.addCheck({ action: 'first' });
    const ts2 = failureCheckQueue.addCheck({ action: 'second' });

    expect(failureCheckQueue.lastAttemptTime()).toBe(ts2);
  });

  test('clearExpired() removes entries older than specified time', () => {
    const now = Date.now();

    // add old entry (11 minutes ago)
    const oldTs = now - 660000; // 11 minutes in ms
    failureCheckQueue.checks.set(oldTs, { action: 'old' });

    // add recent entry
    const recentTs = failureCheckQueue.addCheck({ action: 'recent' });

    // clear entries older than 10 minutes (600000 ms)
    failureCheckQueue.clearExpired();

    expect(failureCheckQueue.checks.has(oldTs)).toBe(false);
    expect(failureCheckQueue.checks.has(recentTs)).toBe(true);
  });

  test('reset() clears all entries and lastAttempt', () => {
    failureCheckQueue.addCheck({ action: 'test' });
    expect(failureCheckQueue.checks.size).toBeGreaterThan(0);

    failureCheckQueue.reset();
    expect(failureCheckQueue.checks.size).toBe(0);
    expect(failureCheckQueue.lastCheck).toBeNull();
  });
});
