const { randomUUID } = require('crypto');
const bcrypt = require('bcrypt');
const { GraphQLError } = require('graphql');
const { createImageToken, createUserToken } = require('../auth');
const { MAX_IMAGE_BYTES, imageExtension } = require('../images');

const SALT_ROUNDS = 10;
const MAX_IMAGES_PER_USER = 10;
const UNIQUE_VIOLATION = '23505';

const PASSWORD_RULES = [/[a-z]/, /[A-Z]/, /\d/, /[!@#$%^&*(),.?":{}|<>]/, /^.{8,72}$/];

const badInput = (message) => new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT' } });

function requireUser(userId) {
  if (!userId) {
    throw new GraphQLError('Please log in again.', { extensions: { code: 'UNAUTHENTICATED' } });
  }
}

const imageUrl = (id) => `/images/${createImageToken(id)}`;

const resolvers = {
  Query: {
    me: async (_, __, { pool, userId }) => {
      if (!userId) return null;
      const res = await pool.query('SELECT id, username, email FROM users WHERE id = $1', [userId]);
      return res.rows[0];
    },
    myImages: async (_, __, { pool, userId }) => {
      requireUser(userId);
      const res = await pool.query('SELECT id FROM images WHERE user_id = $1 ORDER BY id DESC', [userId]);
      return res.rows.map(({ id }) => ({ id, url: imageUrl(id) }));
    },
  },
  Mutation: {
    // Register a new user
    addUser: async (_, { username, email, password }, { pool }) => {
      if (!/^[\w.-]{3,50}$/.test(username)) {
        throw badInput('The username needs 3 to 50 letters, numbers, dots, dashes or underscores.');
      }
      if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 255) throw badInput('Please enter a valid email.');
      if (!PASSWORD_RULES.every((rule) => rule.test(password))) {
        throw badInput('The password does not meet all the requirements.');
      }

      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      try {
        const res = await pool.query(
          'INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id, username, email',
          [username, email, hashedPassword],
        );
        return res.rows[0];
      } catch (err) {
        if (err.code === UNIQUE_VIOLATION) throw badInput('That username is already taken.');
        throw err;
      }
    },

    login: async (_, { username, password }, { pool }) => {
      const res = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
      const user = res.rows[0];

      if (!user || !(await bcrypt.compare(password, user.password))) {
        throw badInput('The username or password is not correct.');
      }
      return { token: createUserToken(user) };
    },

    uploadImage: async (_, { file }, { pool, storage, userId }) => {
      requireUser(userId);

      const data = Buffer.from(file, 'base64');
      if (data.length > MAX_IMAGE_BYTES) throw badInput('Please choose an image smaller than 3 MB.');
      const extension = imageExtension(data);
      if (!extension) throw badInput('Please choose a JPEG, PNG, GIF or WebP image.');

      const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM images WHERE user_id = $1', [userId]);
      if (rows[0].count >= MAX_IMAGES_PER_USER) {
        throw badInput(`This demo keeps up to ${MAX_IMAGES_PER_USER} images for each user.`);
      }

      const name = `images/${userId}/${randomUUID()}.${extension}`;
      await storage.put(name, data);
      const res = await pool.query('INSERT INTO images (user_id, image_url) VALUES ($1, $2) RETURNING id', [
        userId,
        name,
      ]);
      return { url: imageUrl(res.rows[0].id), message: 'Image uploaded successfully!' };
    },
  },
};

module.exports = resolvers;
