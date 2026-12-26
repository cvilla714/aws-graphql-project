require('dotenv').config({ quiet: true });
const express = require('express');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@as-integrations/express5');
const typeDefs = require('./graphql/schema');
const resolvers = require('./graphql/resolvers');
const { readImageToken, readUserToken } = require('./auth');
const { contentType } = require('./images');

function createApp({ pool, storage }) {
  const app = express();
  app.disable('x-powered-by');

  const server = new ApolloServer({ typeDefs, resolvers });
  server.startInBackgroundHandlingStartupErrorsByLoggingAndFailingAllRequests();

  app.use(
    '/graphql',
    express.json({ limit: '5mb' }), // An image of 3 MB grows by a third as base64
    expressMiddleware(server, {
      context: async ({ req }) => ({ pool, storage, userId: readUserToken(req) }),
    }),
  );

  // Opens an image from the signed link that GraphQL returns
  app.get('/images/:token', async (req, res) => {
    const imageId = readImageToken(req.params.token);
    const { rows } = await pool.query('SELECT image_url FROM images WHERE id = $1', [imageId]);
    const image = rows[0] && (await storage.get(rows[0].image_url));
    if (!image) {
      res.status(404).send('This image link is not valid or has expired.');
      return;
    }
    res.set({
      'Content-Type': contentType(rows[0].image_url),
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(image);
  });

  return app;
}

module.exports = createApp;
