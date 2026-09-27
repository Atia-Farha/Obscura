export interface ICheckoutSessionResponse {
  sessionId: string;
  url: string;
}

export interface IPortalSessionResponse {
  url: string;
}

export interface ITierInfoResponse {
  tier: "FREE" | "PRO";
  expiresAt: Date | null;
  limits: {
    maxShareSize: number; // in bytes
    maxActiveShares: number;
    maxExpiryHours: number;
  };
}