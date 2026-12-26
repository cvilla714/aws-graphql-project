const jwt = require('jsonwebtoken');

function secret() {
  if (!process.env.JWT_SECRET) throw new Error('Set the JWT_SECRET environment variable.');
  return process.env.JWT_SECRET;
}

// Each kind of token has its own audience, so an image link can't be used to sign in
function verify(token, audience) {
  const key = secret();
  try {
    return jwt.verify(token, key, { audience, algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

const createUserToken = (user) =>
  jwt.sign({ userId: user.id, username: user.username }, secret(), { audience: 'user', expiresIn: '1d' });

const createImageToken = (imageId) => jwt.sign({ imageId }, secret(), { audience: 'image', expiresIn: '1h' });

function readUserToken(req) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  return scheme === 'Bearer' && token ? verify(token, 'user')?.userId : undefined;
}

const readImageToken = (token) => verify(token, 'image')?.imageId;

module.exports = { createImageToken, createUserToken, readImageToken, readUserToken };
