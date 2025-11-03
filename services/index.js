require('dotenv').config({ quiet: true });

const fastify = require('fastify')({ logger: true });
const helmet = require('@fastify/helmet');
const rateLimit = require('@fastify/rate-limit');
const listenMock = require('../mock-server');
const retryRequest = require('../utils/retryRequest.js');
const { pollRequest, pollState } = require('../utils/pollRequest.js');
const failureQueue = require('../utils/failureQueue.js');

fastify.register(helmet);
fastify.register(rateLimit, { max: 1000, timeWindow: "1 minute" });

fastify.get('/getUsers', async (request, reply) => {
    const resp = await fetch('http://event.com/getUsers');
    const data = await resp.json();
    reply.send(data);
});

fastify.post('/addEvent', async (request, reply) => {
  try {
  
    const body = JSON.stringify({
      id: new Date().getTime(),
        ...request.body
    });

    const dummyBody = JSON.stringify({
      "name": "dummy",
      "userId": "-1"
    });
    
    if (failureQueue.hasRecentFailure() && !pollState.isPolling) {
      pollRequest('http://event.com/addEvent', { method: 'POST', body: dummyBody });
      return reply.code(503).send("unable to add event, temporary unavailable (started polling)");
    } else if (pollState.isPolling && !pollState.isOk) {
      return reply.code(503).send("unable to add event, temporary unavailable (curently polling)");
    }
    
    // todo: change the delay in retryRequest for production
    const resp = await retryRequest(
      'http://event.com/addEvent', 
      { method: 'POST', body: body }, 
      5, 
      0.1
    ); // low test numbers
    if (resp.ok) {
      const data = await resp.json();
      return reply.send(data);
    } else if(resp.status == 503) {
      fastify.log.warn('failure added to queue');
      failureQueue.addFail({ method: 'POST', body: body }); // only tracking 503 for now
      return reply.code(resp.status).send("unable to add event, temporary unavailable");
    } else {
      // console.log(resp);
      return reply.code(resp.status).send(resp.statusText);
    }
  } catch(err) {
    fastify.log.error(err);
    throw err;
  }
});

fastify.get('/getEvents', async (request, reply) => {  
    const resp = await fetch('http://event.com/getEvents');
    const data = await resp.json();
    reply.send(data);
});

fastify.get('/getEventsByUserId/:id', async (request, reply) => {
    const { id } = request.params;
    const user = await fetch('http://event.com/getUserById/' + id);
    const userData = await user.json();
    const userEvents = userData.events;
    
    const eventArray = await Promise.all(
      userEvents.map(async (id) => {
      const res = await fetch(`http://event.com/getEventById/${id}`);
      return res.json();
    })
);
    reply.send(eventArray);
});

fastify.listen({ port: 3000 }, (err) => {
  listenMock();
    if (err) {
      fastify.log.error(err);
      process.exit();
    }
});
