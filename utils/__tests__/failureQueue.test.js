// failureTracker.test.js
const failureQueue = require('../failureQueue.js');

describe('FailureQueue', () => {

  // Reset the tracker before each test to ensure isolation
  beforeEach(() => {
    failureQueue.reset();
  });

  test('addFail should add a new failure', () => {
    expect(failureQueue.failures.size).toBe(0);
    failureQueue.addFail({ error: 'Test failure' });
    expect(failureQueue.failures.size).toBe(1);

    const lastEntry = Array.from(failureQueue.failures.values()).pop();
    expect(lastEntry).toEqual({ error: 'Test failure' });
  });

  test('reset should clear all failures and lastFailureTime()', () => {
    const now = Math.floor(Date.now());
    // Mock Date.now() to control timestamps
    const lastFail = now * 1000;
    jest.spyOn(global.Date, 'now')
      .mockImplementationOnce(() => (now - 20) * 1000)  // oldest
      .mockImplementationOnce(() => (now - 10) * 1000)  // middle
      .mockImplementationOnce(() => lastFail);        // latest

    failureQueue.addFail({ error: 'Fail 1' });
    failureQueue.addFail({ error: 'Fail 2' });
    failureQueue.addFail({ error: 'Fail 3' });
    expect(failureQueue.failures.size).toBe(3);
    expect(failureQueue.lastFailureTime()).toBe(lastFail);

    failureQueue.reset();
    expect(failureQueue.failures.size).toBe(0);
    expect(failureQueue.lastFailureTime()).toBe(undefined);
    
    // Restore Date.now
    global.Date.now.mockRestore();
  });

  test('hasRecentFailure should return false if fewer than 3 failures', () => {
    failureQueue.addFail({ error: 'Fail 1' });
    failureQueue.addFail({ error: 'Fail 2' });
    expect(failureQueue.hasRecentFailure()).toBe(false);
  });

  test('hasRecentFailure should return true if last 3 failures are within 30000 ms', () => {
    const now = Date.now();

    // Mock Date.now() to control timestamps
    jest.spyOn(global.Date, 'now')
      .mockImplementationOnce(() => (now - 20000))  // oldest
      .mockImplementationOnce(() => (now - 10000))  // middle
      .mockImplementationOnce(() => now);        // latest

    failureQueue.addFail({ error: 'Fail 1' });
    failureQueue.addFail({ error: 'Fail 2' });
    failureQueue.addFail({ error: 'Fail 3' });

    expect(failureQueue.hasRecentFailure()).toBe(true);

    // Restore Date.now
    global.Date.now.mockRestore();
  });

  test('hasRecentFailure should return false if last 3 failures are more than 30000 ms apart', () => {
    const now = Date.now();

    jest.spyOn(global.Date, 'now')
      .mockImplementationOnce(() => now - 40000) // oldest
      .mockImplementationOnce(() => now - 10000)  // middle
      .mockImplementationOnce(() => now);        // latest

    failureQueue.addFail({ error: 'Fail 1' });
    failureQueue.addFail({ error: 'Fail 2' });
    failureQueue.addFail({ error: 'Fail 3' });

    expect(failureQueue.hasRecentFailure()).toBe(false);

    global.Date.now.mockRestore();
  });
});


describe('FailureQueue.clearExpired()', () => {
  beforeEach(() => {
    // Reset the queue before each test
    failureQueue.reset();
  });

  test('removes entries older than the given expiration window', () => {
    const now = Date.now();

    jest.spyOn(global.Date, 'now')
      .mockImplementationOnce(() => (now - 700000)) // 700,000 ms = 11.6 min ago
      .mockImplementationOnce(() => (now - 500000)) // 8.3 min ago
      .mockImplementationOnce(() => now - 100000);    // 1.6 min ago

    failureQueue.addFail({ error: 'Fail 1' });
    failureQueue.addFail({ error: 'Fail 2' });
    failureQueue.addFail({ error: 'Fail 3' });

    expect(failureQueue.failures.size).toBe(3);
    // Call clearExpired with 10 minutes (600,000 ms)
    failureQueue.clearExpired(600000);
    expect(failureQueue.failures.size).toBe(2);

    // Collect remaining keys
    const remainingKeys = [...failureQueue.failures.keys()];

    // The oldest one (700,000 ms ago) should be gone
    expect(remainingKeys.some(k => k <= now - 600000)).toBe(false);

    // The newer ones should remain
    expect(remainingKeys.some(k => k > now - 600000)).toBe(true);

    global.Date.now.mockRestore();
    
  });

  test('keeps all entries if none are expired', () => {
    const now = Date.now();

    jest.spyOn(global.Date, 'now')
      .mockImplementationOnce(() => (now - 200000)) // 200,000 ms = 3.2 min ago
      .mockImplementationOnce(() => now - 100000);  // 1.6 min ago

    failureQueue.addFail({ error: 'Fail 1' });
    failureQueue.addFail({ error: 'Fail 2' });

    expect(failureQueue.failures.size).toBe(2);
    failureQueue.clearExpired(600000); // 10-minute threshold
    expect(failureQueue.failures.size).toBe(2);

    global.Date.now.mockRestore();
  });

  test('removes all entries if all are expired', () => {
    const now = Date.now();

    jest.spyOn(global.Date, 'now')
      .mockImplementationOnce(() => now - 900000) // 15 min ago
      .mockImplementationOnce(() => now - 800000);  // // 13 min ago

    failureQueue.addFail({ error: 'Fail 1' });
    failureQueue.addFail({ error: 'Fail 2' });

    expect(failureQueue.failures.size).toBe(2);
    failureQueue.clearExpired(600000);
    expect(failureQueue.failures.size).toBe(0);
  });
});

