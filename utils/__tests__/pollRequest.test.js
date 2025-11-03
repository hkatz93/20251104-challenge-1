const { pollRequest, pollState } = require('../pollRequest.js');

jest.useFakeTimers();

// mock fetch globally
global.fetch = jest.fn();

describe('pollRequest', () => {
  beforeEach(() => {
    // reset pollState and fetch mock
    pollState.isPolling = false;
    pollState.isOk = false;
    fetch.mockReset();
  });

  test('sets pollState.isOk to true when fetch returns 200 immediately', async () => {
    fetch.mockResolvedValueOnce({ status: 200 });

    const promise = pollRequest('https://example.com', { method: 'GET' }, 1000, 4000);

    // run all pending timers (sleep)
    await jest.advanceTimersByTimeAsync(0);
    await promise;

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(pollState.isOk).toBe(true);
    expect(pollState.isPolling).toBe(false);
  });

  test('retries when fetch returns 503, then succeeds', async () => {
    // first call -> 503, second call -> 200
    fetch
      .mockResolvedValueOnce({ status: 503 })
      .mockResolvedValueOnce({ status: 200 });

    const promise = pollRequest('https://example.com', { method: 'GET' }, 1000, 4000);

    // advance timers for first sleep (simulate waiting)
    await jest.advanceTimersByTimeAsync(1000);

    await promise;

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(pollState.isOk).toBe(true);
    expect(pollState.isPolling).toBe(false);
  });

  test('stops polling after timeout', async () => {
    // always returns 503
    fetch.mockResolvedValue({ status: 503 });

    const promise = pollRequest('https://example.com', { method: 'GET' }, 1000, 2000);

    // advance timers past timeout
    await jest.advanceTimersByTimeAsync(3000);

    await promise;

    expect(fetch).toHaveBeenCalled();
    expect(pollState.isOk).toBe(false);
    expect(pollState.isPolling).toBe(false);
  });

  // TODO: test gets stuck > 5000 ms 
  // test('handles fetch error gracefully', async () => {
  //   fetch.mockRejectedValueOnce(new Error('Network error'));

  //   const promise = pollRequest('https://example.com', { method: 'GET' }, 1000, 2000);

  //   // advance timers to simulate waiting
  //   await jest.advanceTimersByTimeAsync(1000);

  //   await promise;

  //   expect(pollState.isOk).toBe(false);
  //   expect(pollState.isPolling).toBe(false);
  // });
});
