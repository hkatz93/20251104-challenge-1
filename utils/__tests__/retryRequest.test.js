// retryRequest.test.js
const retryRequest = require('../retryRequest.js'); // adjust path
const { setTimeout } = require('timers/promises');

// Mock fastify and its logger before requiring the module
jest.mock('fastify', () => {
  const mockLogger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
  return () => ({ log: mockLogger });
});

// Mock timers/promises to skip real delays
jest.mock('timers/promises', () => ({
  setTimeout: jest.fn(() => Promise.resolve()),
}));

// Global fetch mock
global.fetch = jest.fn();

describe('retryRequest()', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns immediately when fetch resolves with status 200', async () => {
    const mockResp = { status: 200, headers: {}, ok: true };
    global.fetch.mockResolvedValueOnce(mockResp);

    const result = await retryRequest('https://example.com', { method: 'GET' });

    expect(result).toBe(mockResp);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(setTimeout).not.toHaveBeenCalled();
  });

  test('retries on 503 and respects retry limit', async () => {
    // todo put in retry limit
    const mock503 = { status: 503, headers: {}, ok: false };
    const mock200 = { status: 200, headers: {}, ok: true };

    global.fetch
      .mockResolvedValueOnce(mock503)
      .mockResolvedValueOnce(mock503)
      .mockResolvedValueOnce(mock200);

    const result = await retryRequest('https://example.com', { method: 'GET' }, 5, 0.1);

    expect(global.fetch).toHaveBeenCalledTimes(3);
    expect(result).toBe(mock200);
    expect(setTimeout).toHaveBeenCalled(); // retried with delay
  });

  test('stops retrying and returns after final 503', async () => {
    const mock503 = { status: 503, headers: {}, ok: false };
    global.fetch.mockResolvedValue(mock503);

    const result = await retryRequest('https://example.com', { method: 'GET' }, 3, 0.1);

    expect(global.fetch).toHaveBeenCalledTimes(3);
    expect(result).toBe(mock503);
  });

  test('waits and retries on fetch error', async () => {
    global.fetch
      .mockRejectedValueOnce(new Error('network fail'))
      .mockResolvedValueOnce({ status: 200, headers: {}, ok: true });

    const result = await retryRequest('https://example.com', { method: 'GET' });

    expect(result.status).toBe(200);
    expect(setTimeout).toHaveBeenCalled();
  });

  test('returns false after exceeding max retries', async () => {
    global.fetch.mockRejectedValue(new Error('network down'));

    const result = await retryRequest('https://example.com', { method: 'GET' }, 2, 0.1);

    expect(result).toBe(false);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
