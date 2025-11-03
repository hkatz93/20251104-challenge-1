/**
 * A simple in-memory tracker for failure events using a Map().
 * Keys are timestamps (in seconds) and values are JSON objects describing the failure.
 */
class FailureQueue {
  constructor() {
    this.failures = new Map();
    this.lastFailure = null;
  }

  /**
   * Adds a new failure to the map.
   * @param {Object} jsonInput - Any JSON-like object describing the failure.
   * 
   * @returns {integer} Map key based on microsecond timestamp
   */
  addFail(jsonInput) {
    const timestamp = Date.now(); // milliseconds since epoch
    this.failures.set(timestamp, jsonInput);
    return timestamp;
  }

  /**
   * Deletes all entries in the map.
   */
  reset() {
    this.failures.clear();
    this.lastFailure = null;
  }

  /**
   * Checks if the 3rd most recent failure happened within 30 seconds
   * of the latest (most recent) failure.
   * @returns {boolean}
   */
  hasRecentFailure(lastRequests = 3, msecWindow = 30000) {
    if (this.failures.size < lastRequests) {
      return false; // not enough data
    }

    const lastThree = [];
    for (const entry of this.failures) { // O(n) for large queues
      if (lastThree.length === lastRequests) {
        lastThree.shift(); // remove oldest to keep only 3
      }
      lastThree.push(entry);
    }
    // test if last 3 failures are within 30000 ms
    if (lastThree[2][0] - lastThree[0][0] <= msecWindow) {
      return true;
    } else {
      return false;
    }
  }

  /**
   * @returns {integer} timestamp based on micro seconds since epoch
   */
  lastFailureTime() {
    if (this.lastFailure) {
      return this.lastFailure;
    }
    let lastValue;
      for (const key of this.failures.keys()) {
      lastValue = key;
    }
    this.lastFailure = lastValue;
    return lastValue;
  }

  /**
   * removes all entries older than time in ms
   * 
   * @param {integer} beforeNow - microseconds (default 10 minutes)
   */
  clearExpired(beforeNow = 600000) {
    const expireTime = Date.now() - beforeNow;
    for (const [key, ] of this.failures.entries()) {
      if (key < expireTime) {
        this.failures.delete(key);
      } else {
        return; // terminate early since queue is chronological
      }
    }
    return;
  }

}

// Export a singleton instance (shared across imports)
module.exports = new FailureQueue();
