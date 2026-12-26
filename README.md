# Full-Stack Image Upload Application

An app where people register, log in and upload images that only they can see. Built with **Node.js**, **Express**, **GraphQL (Apollo)**, **PostgreSQL** and **React**.

**[Live demo](https://cosmel-node-images.vercel.app)**

## Features

- **GraphQL API** built with Apollo Server and Express for users, authentication and images.
- **JWT authentication**, with passwords hashed by bcrypt.
- **Image uploads** to AWS S3 or Vercel Blob. Only JPEG, PNG, GIF and WebP files up to 3 MB are accepted.
- **Private gallery**. Images open through signed links that expire after an hour.

## Run it locally

You need Node.js 22 and a PostgreSQL database.

1. Create `backend/.env`:

   ```
   DATABASE_URL=postgres://user:password@localhost:5432/images
   JWT_SECRET=a-long-random-text
   ```

2. Start the backend at http://localhost:4000:

   ```bash
   cd backend
   npm install
   npm run migrate
   npm start
   ```

3. In a second terminal, start the frontend at http://localhost:3000:

   ```bash
   cd frontend
   npm install
   npm start
   ```

Images are saved in `backend/uploads` unless a storage service is set up.

## Tests

Run `npm test` in `backend` and in `frontend`. The backend tests use a PostgreSQL that runs in memory.

## Settings

| Variable | Use |
| --- | --- |
| `DATABASE_URL` | Required. PostgreSQL address. |
| `JWT_SECRET` | Required. A long random text that signs the tokens. |
| `BLOB_STORE_ID` | Set by Vercel when a private Blob store is connected. |
| `AWS_S3_BUCKET`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Optional. Use AWS S3 for the images. |

## Deploy on Vercel

`vercel.json` runs the frontend and the backend as two services at one address. Connect a PostgreSQL database and a private Blob store to the project, and set `JWT_SECRET`. Each deployment creates any missing tables.
