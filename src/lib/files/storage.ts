/** Private file storage: an S3 bucket when configured, otherwise a local folder. */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export type Download = { url: string } | { bytes: Uint8Array };

function s3() {
  const { S3_BUCKET, S3_REGION, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env;
  if (!S3_BUCKET) return null;
  const client = new S3Client({
    region: S3_REGION || "auto",
    ...(S3_ENDPOINT ? { endpoint: S3_ENDPOINT, forcePathStyle: true } : {}),
    ...(S3_ACCESS_KEY_ID && S3_SECRET_ACCESS_KEY
      ? { credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY } }
      : {}),
  });
  return { client, bucket: S3_BUCKET };
}

/** Keys are our own UUIDs; anything else is refused so no path can escape. */
function localPath(key: string): string {
  if (!/^[0-9a-f-]{36}$/.test(key)) throw new Error("Bad file key");
  // The folder is chosen at run time; the build must not try to bundle it.
  return path.join(/*turbopackIgnore: true*/ process.env.STORAGE_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), ".storage"), key);
}

export async function putFile(key: string, bytes: Uint8Array, contentType: string) {
  const bucket = s3();
  if (bucket) {
    await bucket.client.send(new PutObjectCommand({ Bucket: bucket.bucket, Key: key, Body: bytes, ContentType: contentType }));
    return;
  }
  const file = localPath(key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, bytes);
}

/** With S3 this is a link that works for one minute. */
export async function getFile(key: string, disposition: string): Promise<Download> {
  const bucket = s3();
  if (!bucket) return { bytes: await readFile(/*turbopackIgnore: true*/ localPath(key)) };
  const command = new GetObjectCommand({ Bucket: bucket.bucket, Key: key, ResponseContentDisposition: disposition });
  return { url: await getSignedUrl(bucket.client, command, { expiresIn: 60 }) };
}

export async function deleteFile(key: string) {
  const bucket = s3();
  if (bucket) await bucket.client.send(new DeleteObjectCommand({ Bucket: bucket.bucket, Key: key }));
  else await rm(localPath(key), { force: true });
}
