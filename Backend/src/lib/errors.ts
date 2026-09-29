// src/lib/errors.ts
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public meta?: object
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const ErrorCodes = {
  SHARE_NOT_FOUND: "SHARE_NOT_FOUND",
  SHARE_EXPIRED: "SHARE_EXPIRED",
  SHARE_REVOKED: "SHARE_REVOKED",
  SHARE_USAGE_EXHAUSTED: "SHARE_USAGE_EXHAUSTED",
  TIER_SIZE_EXCEEDED: "TIER_SIZE_EXCEEDED",
  TIER_EXPIRY_EXCEEDED: "TIER_EXPIRY_EXCEEDED",
  TIER_ACTIVE_SHARES_EXCEEDED: "TIER_ACTIVE_SHARES_EXCEEDED",
  UPLOAD_INCOMPLETE: "UPLOAD_INCOMPLETE",
  INVALID_GRANT_TOKEN: "INVALID_GRANT_TOKEN",
  RATE_LIMITED: "RATE_LIMITED",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  FORBIDDEN: "FORBIDDEN",
  VALIDATION_FAILED: "VALIDATION_FAILED",
};