import fs from 'node:fs/promises';
import path from 'node:path';
import { contentType } from './images.js';

// Each storage has put(name, data) and get(name), which returns null when the file is missing

async function s3Storage(bucket) {
  const { GetObjectCommand, PutObjectCommand, S3Client } = await import('@aws-sdk/client-s3');
  const s3 = new S3Client({ region: process.env.AWS_REGION || 'us-east-1' });

  return {
    put: (name, data) =>
      s3.send(new PutObjectCommand({ Bucket: bucket, Key: name, Body: data, ContentType: contentType(name) })),
    get: async (name) => {
      try {
        const { Body } = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: name }));
        return Buffer.from(await Body.transformToByteArray());
      } catch (err) {
        if (err.name === 'NoSuchKey') return null;
        throw err;
      }
    },
  };
}

async function vercelBlobStorage() {
  const blob = await import('@vercel/blob');

  return {
    put: (name, data) => blob.put(name, data, { access: 'private', contentType: contentType(name) }),
    get: async (name) => {
      const result = await blob.get(name, { access: 'private' });
      return result && Buffer.from(await new Response(result.stream).arrayBuffer());
    },
  };
}

function folderStorage(folder) {
  return {
    put: async (name, data) => {
      const file = path.join(folder, name);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, data);
    },
    get: async (name) => {
      try {
        return await fs.readFile(path.join(folder, name));
      } catch (err) {
        if (err.code === 'ENOENT') return null;
        throw err;
      }
    },
  };
}

function chooseStorage() {
  if (process.env.AWS_S3_BUCKET) return s3Storage(process.env.AWS_S3_BUCKET);
  if (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN) return vercelBlobStorage();
  return folderStorage(path.join(import.meta.dirname, 'uploads'));
}

export default await chooseStorage();
