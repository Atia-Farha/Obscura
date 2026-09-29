// src/config/r2.ts
import {
  S3Client,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Cloudflare R2 / S3 Client
const getEndpoint = () => {
  const endpointEnv = process.env.R2_ENDPOINT;
  if (endpointEnv && endpointEnv.startsWith("http")) {
    return endpointEnv;
  }
  const accountId = (process.env.R2_ACCOUNT_ID || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (accountId) {
    return `https://${accountId}.r2.cloudflarestorage.com`;
  }
  return undefined;
};

export const r2Client = new S3Client({
  region: "auto",
  endpoint: getEndpoint(),
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || "",
  },
});

const BUCKET_NAME = process.env.R2_BUCKET || "obscura-objects";

// Initiate Multipart Upload
export async function createMultipartUpload(objectKey: string) {
  const command = new CreateMultipartUploadCommand({
    Bucket: BUCKET_NAME,
    Key: objectKey,
  });
  const res = await r2Client.send(command);
  return res.UploadId!;
}

// Generate Presigned PUT URL (1 hour TTL)
export async function getPresignedPartUrl(
  objectKey: string,
  uploadId: string,
  partNumber: number
) {
  const command = new UploadPartCommand({
    Bucket: BUCKET_NAME,
    Key: objectKey,
    UploadId: uploadId,
    PartNumber: partNumber,
  });
  return await getSignedUrl(r2Client, command, { expiresIn: 3600 });
}

// Complete Multipart Upload
export async function completeMultipartUpload(
  objectKey: string,
  uploadId: string,
  parts: { PartNumber: number; ETag: string }[]
) {
  const command = new CompleteMultipartUploadCommand({
    Bucket: BUCKET_NAME,
    Key: objectKey,
    UploadId: uploadId,
    MultipartUpload: { Parts: parts },
  });
  await r2Client.send(command);
}

// Abort Multipart Upload
export async function abortMultipartUpload(objectKey: string, uploadId: string) {
  const command = new AbortMultipartUploadCommand({
    Bucket: BUCKET_NAME,
    Key: objectKey,
    UploadId: uploadId,
  });
  await r2Client.send(command);
}

// Verify Object Exists (HeadObject)
export async function verifyObjectExists(objectKey: string) {
  const command = new HeadObjectCommand({
    Bucket: BUCKET_NAME,
    Key: objectKey,
  });
  return await r2Client.send(command);
}

// Generate Presigned GET Download URL (15 min TTL)
export async function getPresignedDownloadUrl(objectKey: string) {
  const command = new GetObjectCommand({
    Bucket: BUCKET_NAME,
    Key: objectKey,
  });
  return await getSignedUrl(r2Client, command, { expiresIn: 900 });
}

// Delete Object from R2
export async function deleteObjectFromR2(objectKey: string) {
  const command = new DeleteObjectCommand({
    Bucket: BUCKET_NAME,
    Key: objectKey,
  });
  await r2Client.send(command);
}