const serverless = require('serverless-http');
const app = require('../../server');
const handler = serverless(app);

exports.handler = async (event, context) => {
  event.path = event.path.replace('/.netlify/functions/api', '/api');
  return handler(event, context);
};
