import 'dotenv/config';
import express from 'express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import typeDefs from './graphql/schema.js';
import resolvers from './graphql/resolvers.js';
import { readImageToken, readUserToken } from './auth.js';
import { contentType } from './images.js';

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

export default createApp;
