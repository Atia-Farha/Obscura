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
  cancelAtPeriodEnd?: boolean;
  limits: {
    maxShareSize: number; // in bytes
    maxActiveShares: number;
    maxExpiryHours: number;
  };
}

export interface IToggleRenewalResponse {
  cancelAtPeriodEnd: boolean;
  status: string;
  periodEnd: Date | null;
}