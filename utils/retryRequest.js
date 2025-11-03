const fastify = require('fastify')({ logger: true });
const { setTimeout } = require('timers/promises');


/**
 * Check the health of a remote service with retries, exponential backoff, and jitter.
 * 
 * @param {string} targetUrl - URL to check (e.g., "https://api.example.com/health")
 * @param {string} method - 'GET' | 'POST'
 * @param {string} body - body of the request, usually JSON
 * @param {number} maxRetries - Maximum retry attempts
 * @param {number} baseDelay - Base delay in seconds
 */
async function retryRequest(targetUrl, { method, body }, maxRetries = 5, baseDelay = 1.0) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const lastAttempt = (attempt == (maxRetries - 1));
    try {
      const resp = await fetch(targetUrl, { method, body });
      fastify.log.info('checkServiceHealth body =', body); // TODO: showing as blank, ok?
      const { status, headers } = resp;

      if (status === 200) {
        fastify.log.info(`200 HTTP to ${targetUrl}`);
        return resp;
      } else if (status === 503) {
        // Respect Retry-After if provided
        const retryAfter = parseInt(headers['retry-after'], 10);
        let delay;
        if (!isNaN(retryAfter)) {
          delay = retryAfter;
        } else {
          // Jitter added to reduce pattern-based traffic
          delay = baseDelay * Math.pow(2, attempt) + Math.random() * 0.5;
        }

        if (!lastAttempt) {
          fastify.log.warn(`503 received from ${targetUrl}. Retrying in ${delay.toFixed(2)} seconds...`);
          await setTimeout(delay * 1000);
        } else {
          fastify.log.warn(`503 received from ${targetUrl}. No more retries`);
          return resp;
        }
        
      } else {
        fastify.log.warn(`Unexpected status: ${status} from ${targetUrl}`);
        return resp;
      }
    } catch (err) {
      fastify.log.error(`Request failed to ${targetUrl}: ${err.message}`);
      const delay = baseDelay * Math.pow(2, attempt);
      await setTimeout(delay * 1000);
    }
  }

  // TODO the loop should not hit this 
  fastify.log.error(`Service to ${targetUrl} is still unavailable after ${maxRetries} retries.`);
  return false;
}

module.exports = retryRequest;

