// src/middleware/auth.ts
import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import { auth as betterAuthInstance } from "../lib/auth"; // 👈 Better Auth Config

import { fromNodeHeaders } from "better-auth/node";

declare global {
  namespace Express {
    interface Request {
      user?: {
        email: string;
        name: string;
        userId: string;
        role: string;
      };
    }
  }
}

export const auth = (...requiredRoles: string[]) => {
  return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    // Support Bearer Token in Authorization header (Postman / Swagger / Mobile / Fetch)
    const authHeader = req.headers.authorization;
    if (
      authHeader &&
      authHeader.startsWith("Bearer ") &&
      !req.headers.cookie?.includes("better-auth.session_token")
    ) {
      const token = authHeader.split(" ")[1];
      const existingCookie = req.headers.cookie || "";
      req.headers.cookie = existingCookie
        ? `${existingCookie}; better-auth.session_token=${token}`
        : `better-auth.session_token=${token}`;
    }

    const session = await betterAuthInstance.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      const error: any = new Error("You are not logged in. Please log in to access this resource.");
      error.statusCode = 401;
      throw error;
    }

    const user = session.user as any;

    if (requiredRoles.length && !requiredRoles.includes(user.role || "USER")) {
      const error: any = new Error("Forbidden. You don't have permission to access this resource.");
      error.statusCode = 403;
      throw error;
    }

    // ৩. req.user এ আইডি ও ইমেইল যুক্ত করা
    req.user = {
      email: user.email,
      name: user.name || "",
      userId: user.id,
      role: user.role || "USER",
    };

    next();
  });
};