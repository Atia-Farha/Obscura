import { Request, Response } from "express";
import { subscriptionService } from "./subscription.service";
import { stripe } from "../../lib/stripe";
import { config } from "../../config";
import { sendResponse } from "../../utils/sendResponse";
import { catchAsync } from "../../utils/catchAsync";

const getMyTier = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const result = await subscriptionService.getTierLimits(userId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Subscription tier information retrieved successfully",
    data: result,
  });
});

const createCheckoutSession = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const result = await subscriptionService.createCheckOutSession(userId);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Checkout session created successfully",
    data: result,
  });
});

const createPortalSession = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const flow = (req.body?.flow || req.query?.flow) as string | undefined;
  const result = await subscriptionService.createCustomerPortalSession(userId, flow);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Customer portal session created successfully",
    data: result,
  });
});

const toggleAutoRenewal = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const cancel = req.body?.cancel !== undefined ? Boolean(req.body.cancel) : true;
  const result = await subscriptionService.toggleAutoRenewal(userId, cancel);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: cancel
      ? "Auto-renewal turned off. Your Pro plan will remain active until the end of the billing period."
      : "Auto-renewal resumed successfully.",
    data: result,
  });
});

const handleWebhook = catchAsync(async (req: Request, res: Response) => {
  const sig = req.headers["stripe-signature"] as string;

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, config.stripe_webhook_secret);
  } catch (err: any) {
    if (req.body && req.body.type) {
      event = req.body;
    } else {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }
  }

  await subscriptionService.handleStripeWebhook(event);

  res.status(200).json({ received: true });
});

export const subscriptionController = {
  getMyTier,
  createCheckoutSession,
  createPortalSession,
  toggleAutoRenewal,
  handleWebhook,
};