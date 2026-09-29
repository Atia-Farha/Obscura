// src/lib/tiers.ts
export interface TierLimit {
  maxShareSize: number; // bytes
  maxExpiryHours: number;
  maxActiveShares: number;
}

export const TIER_LIMITS: Record<string, TierLimit> = {
  FREE: {
    maxShareSize: 250 * 1024 * 1024, // 250 MB
    maxExpiryHours: 12,              // 12 hours
    maxActiveShares: 3,               // 3 active shares
  },
  PRO: {
    maxShareSize: 2 * 1024 * 1024 * 1024, // 2 GB
    maxExpiryHours: 7 * 24,              // 7 days
    maxActiveShares: 25,                 // 25 active shares
  },
};