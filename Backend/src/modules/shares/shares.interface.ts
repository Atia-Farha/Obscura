// src/modules/shares/shares.interface.ts
export interface ICreateShareInput {
  fileCount: number;
  expectedSize: number;
  expiryHours: number;
  maxUses: number | null;
}

export interface ICompleteShareInput {
  parts: { PartNumber: number; ETag: string }[];
  objectSize: number;
}