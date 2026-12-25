import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const R2_ACCOUNT_ID = (process.env.R2_ACCOUNT_ID || '').trim();
const R2_ACCESS_KEY_ID = (process.env.R2_ACCESS_KEY_ID || '').trim();
const R2_SECRET_ACCESS_KEY = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
const R2_BUCKET_NAME = (process.env.R2_BUCKET_NAME || '').trim();
const R2_PUBLIC_URL = (process.env.R2_PUBLIC_URL || '').trim().replace(/\/+$/, '');
const DB_OBJECT_KEY = 'meta/db.json';

export const R2_ENABLED = Boolean(
  R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME
);

export const R2_PUBLIC_BASE = R2_PUBLIC_URL;
export const R2_BUCKET = R2_BUCKET_NAME;

let s3 = null;
if (R2_ENABLED) {
  s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
  });
}

export async function createPresignedPutUrl(key, contentType, expiresInSec = 3600) {
  if (!s3) throw new Error('R2 is not configured');
  const cmd = new PutObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: key,
    ContentType: contentType || 'application/octet-stream',
  });
  return getSignedUrl(s3, cmd, { expiresIn: expiresInSec });
}

export async function createPresignedGetUrl(key, expiresInSec = 3600, downloadFileName) {
  if (!s3) throw new Error('R2 is not configured');
  const cmd = new GetObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: key,
    ...(downloadFileName
      ? { ResponseContentDisposition: `attachment; filename="${downloadFileName.replace(/"/g, '')}"` }
      : {}),
  });
  return getSignedUrl(s3, cmd, { expiresIn: expiresInSec });
}

export function getPublicObjectUrl(key) {
  if (!key) return '';
  if (R2_PUBLIC_URL) return `${R2_PUBLIC_URL}/${key.replace(/^\/+/, '')}`;
  return '';
}

export async function putBufferToR2(key, body, contentType) {
  if (!s3) throw new Error('R2 is not configured');
  await s3.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: contentType || 'application/octet-stream',
    })
  );
}

export async function deleteR2Object(key) {
  if (!s3 || !key) return;
  try {
    await s3.send(new DeleteObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }));
  } catch (err) {
    console.warn(`[r2] Failed to delete ${key}:`, err?.message);
  }
}

export async function loadDbFromR2() {
  if (!s3) return null;
  try {
    const res = await s3.send(new GetObjectCommand({ Bucket: R2_BUCKET_NAME, Key: DB_OBJECT_KEY }));
    const text = await res.Body.transformToString('utf8');
    return JSON.parse(text);
  } catch (err) {
    if (err?.name === 'NoSuchKey' || err?.$metadata?.httpStatusCode === 404) {
      return null;
    }
    console.warn('[r2] Could not load meta/db.json:', err?.message);
    return null;
  }
}

export async function saveDbToR2(dbObj) {
  if (!s3) return;
  await s3.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: DB_OBJECT_KEY,
      Body: JSON.stringify(dbObj, null, 2),
      ContentType: 'application/json; charset=utf-8',
      CacheControl: 'no-store',
    })
  );
}
