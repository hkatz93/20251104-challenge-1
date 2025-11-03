/**
 * A simple in-memory tracker for failure events using a Map().
 * Keys are timestamps (in seconds) and values are JSON objects describing the failure.
 */
class FailureCheckQueue {
  constructor() {
    this.checks = new Map();
    this.lastCheck = null;
  }

  /**
   * Adds a new failure to the map.
   * @param {Object} jsonInput - Any JSON-like object describing the failure.
   * 
   * @returns {integer} Map key based on microsecond timestamp
   */
  addCheck(jsonInput) {
    const timestamp = Date.now(); // milliseconds since epoch
    this.checks.set(timestamp, jsonInput);
    return timestamp;
  }

  /**
   * Deletes all entries in the map.
   */
  reset() {
    this.checks.clear();
    this.lastCheck = null;
  }

  /**
   * @returns {integer} timestamp based on micro seconds since epoch
   */
  lastAttemptTime() {
    if (this.lastCheck) {
      return this.lastCheck;
    }
    let lastValue;
      for (const key of this.checks.keys()) {
      lastValue = key;
    }
    this.lastCheck = lastValue;
    return lastValue;
  }

  /**
   * removes all entries older than time in ms
   * 
   * @param {integer} beforeNow - microseconds (default 10 minutes)
   */
  clearExpired(beforeNow = 600000) {
    const expireTime = Date.now() - beforeNow;
    for (const [key, ] of this.checks.entries()) { // O(n) for large queues
      if (key < expireTime) {
        this.checks.delete(key);
      } else {
        return; // terminate early since queue is chronological
      }
    }
    return;
  }

}

// Export a singleton instance (shared across imports)
module.exports = new FailureCheckQueue();
