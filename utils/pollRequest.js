const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const pollState = {
  isPolling: false,
  isOk: false,
};


/**
 * Check the health of a remote service in regular intervals
 * 
 * @param {string} targetUrl - URL to check (e.g., "https://api.example.com/health")
 * @param {string} method - 'GET' | 'POST'
 * @param {string} body - body of the request, usually JSON
 * @param {number} baseDelay - Base delay in seconds
 * @param {number} delay - delay in seconds (40 sec default)
 * @param {number} timeout - maximum polling time in seconds (default 10 min)
 */
async function pollRequest(targetUrl, { method, body }, delay = 40000, timeout = 600000) {
  
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    pollState.isPolling = true;
    try {
        const resp = await fetch(targetUrl, { method, body });
        if (resp.status === 200) {
            // const data = await resp.json();
            // console.log('Success! Data received:', data);
            pollState.isOk = true;
            pollState.isPolling = false;
            break; // Stop polling when successful
        } else if (resp.status === 503) {
            pollState.isOk = false;
            // console.log(`Server unavailable, retrying in ${delay/1000} seconds...`);
        } else {
            // we are going to ignore non HTTP 503 errors, these are not service related
            // 
            pollState.isOk = true;
            // console.log(`Unexpected status: ${resp.status}`);
        }
    } catch (err) {
      console.error('Fetch error:', err);
    }
      await sleep(delay);
  }
    pollState.isPolling = false;
}

module.exports = {
  pollRequest,
  pollState,
}