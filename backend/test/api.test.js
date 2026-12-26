process.env.JWT_SECRET = 'only-for-tests';
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { PGlite } = require('@electric-sql/pglite');
const createApp = require('../app');

const PASSWORD = 'Str0ng!password';
const PNG = Buffer.from('\x89PNG\r\n\x1a\nthe rest of the image', 'latin1');

const files = new Map();
const storage = {
  put: async (name, data) => files.set(name, data),
  get: async (name) => files.get(name) || null,
};
const db = new PGlite();
let server;
let address;

before(async () => {
  await db.exec(fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8'));
  server = createApp({ pool: db, storage }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  address = `http://localhost:${server.address().port}`;
});

after(async () => {
  server.close();
  await db.close();
});

async function query(text, variables, token) {
  const response = await fetch(`${address}/graphql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify({ query: text, variables }),
  });
  return response.json();
}

const register = (username, password = PASSWORD) =>
  query(
    `mutation ($username: String!, $password: String!) {
      addUser(username: $username, email: "ada@example.com", password: $password) { username }
    }`,
    { username, password },
  );

const login = (username, password = PASSWORD) =>
  query(
    `mutation ($username: String!, $password: String!) {
      login(username: $username, password: $password) { token }
    }`,
    { username, password },
  );

async function newUser(username) {
  await register(username);
  return (await login(username)).data.login.token;
}

const upload = (token, data) =>
  query(
    'mutation ($file: String!) { uploadImage(file: $file) { url message } }',
    { file: data.toString('base64') },
    token,
  );

const myImages = (token) => query('{ myImages { id url } }', {}, token);

test('registers and signs in a user', async () => {
  const token = await newUser('ada');
  assert.equal((await query('{ me { username } }', {}, token)).data.me.username, 'ada');
  assert.match((await register('ada')).errors[0].message, /already taken/);
  assert.match((await register('weak', 'password')).errors[0].message, /requirements/);
  assert.match((await login('ada', 'wrong')).errors[0].message, /not correct/);
  assert.match((await login('nobody')).errors[0].message, /not correct/);
});

test('uploads an image and opens it from its link', async () => {
  const token = await newUser('grace');
  const { url } = (await upload(token, PNG)).data.uploadImage;
  const response = await fetch(address + url);
  assert.equal(response.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), PNG);
  assert.equal((await fetch(`${address}/images/wrong`)).status, 404);
  assert.equal((await fetch(`${address}/images/${token}`)).status, 404);

  // An image link must not work as a sign-in
  const imageToken = url.split('/').pop();
  assert.equal((await query('{ me { username } }', {}, imageToken)).data.me, null);
});

test('keeps the images of each user private', async () => {
  const [first, second] = [await newUser('first'), await newUser('second')];
  await upload(first, PNG);
  assert.equal((await myImages(first)).data.myImages.length, 1);
  assert.equal((await myImages(second)).data.myImages.length, 0);
  assert.equal((await myImages()).errors[0].extensions.code, 'UNAUTHENTICATED');
});

test('refuses uploads that are not allowed', async () => {
  const token = await newUser('limits');
  assert.match((await upload(undefined, PNG)).errors[0].message, /log in/);
  assert.match((await upload(token, Buffer.from('<svg></svg>'))).errors[0].message, /JPEG/);
  const big = Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024)]);
  assert.match((await upload(token, big)).errors[0].message, /smaller than 3 MB/);

  for (let i = 0; i < 10; i += 1) await upload(token, PNG);
  assert.match((await upload(token, PNG)).errors[0].message, /up to 10 images/);
});
