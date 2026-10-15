import { prisma } from "../../lib/prisma";
import { config } from "../../config";
import { TIER_LIMITS } from "../../lib/tiers";
import {
  ICheckoutSessionResponse,
  IPortalSessionResponse,
  ITierInfoResponse,
  IToggleRenewalResponse,
} from "./subscription.interface";
import { AppError } from "../../utils/AppError";
import { stripe } from "../../lib/stripe";

const getTierLimits = async (userId: string): Promise<ITierInfoResponse> => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { subscription: true },
  });

  const sub = user.subscription;
  const isPro =
    sub?.plan === "PRO" &&
    (sub?.status === "active" || sub?.status === "canceling") &&
    (!sub?.periodEnd || sub?.periodEnd > new Date());
  const activeTier = isPro ? "PRO" : "FREE";
  const limits = TIER_LIMITS[activeTier]!;

  return {
    tier: activeTier,
    expiresAt: sub?.periodEnd || null,
    cancelAtPeriodEnd: sub?.status === "canceling",
    limits: {
      maxShareSize: limits.maxShareSize,
      maxActiveShares: limits.maxActiveShares,
      maxExpiryHours: limits.maxExpiryHours,
    },
  };
};

const createCheckOutSession = async (
  userId: string,
): Promise<ICheckoutSessionResponse> => {
  return await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      include: { subscription: true },
    });

    const sub = user.subscription;
    if (
      sub?.plan === "PRO" &&
      (sub?.status === "active" || sub?.status === "canceling") &&
      (!sub?.periodEnd || sub?.periodEnd > new Date())
    ) {
      throw new AppError(400, "You already have an active PRO subscription!");
    }

    let customerId = sub?.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name || undefined,
        metadata: { userId: user.id },
      });
      customerId = customer.id;

      await tx.subscription.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          stripeCustomerId: customerId,
          plan: "FREE",
          status: "active",
        },
        update: {
          stripeCustomerId: customerId,
        },
      });
    }

    const appBaseUrl = (config.app_url || "http://localhost:3000").trim().replace(/\/+$/, "");

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: config.stripe_product_key,
          quantity: 1,
        },
      ],
      success_url: `${appBaseUrl}/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appBaseUrl}/dashboard/settings?tab=subscription`,
      metadata: {
        userId: user.id,
      },
    });

    if (!session.url) {
      throw new AppError(500, "Failed to create Stripe checkout session");
    }

    return {
      sessionId: session.id,
      url: session.url,
    };
  });
};

const createCustomerPortalSession = async (
  userId: string,
  flow?: string,
): Promise<IPortalSessionResponse> => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { subscription: true },
  });

  const customerId = user.subscription?.stripeCustomerId;
  const subscriptionId = user.subscription?.stripeSubscriptionId;

  if (!customerId) {
    throw new AppError(400, "You do not have an active billing profile!");
  }

  const appBaseUrl = (config.app_url || "http://localhost:3000").trim().replace(/\/+$/, "");
  const defaultReturnUrl = `${appBaseUrl}/dashboard/settings?tab=subscription`;

  let portalSession;
  if (flow === "cancel" && subscriptionId) {
    try {
      portalSession = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: defaultReturnUrl,
        flow_data: {
          type: "subscription_cancel",
          subscription_cancel: {
            subscription: subscriptionId,
          },
          after_completion: {
            type: "redirect",
            redirect: {
              return_url: `${config.app_url}/dashboard?subscription=cancelled`,
            },
          },
        },
      });
    } catch {
      // If subscription was already marked canceled or flow not supported, fallback to standard portal
      portalSession = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: defaultReturnUrl,
      });
    }
  } else {
    portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: defaultReturnUrl,
    });
  }

  return {
    url: portalSession.url,
  };
};

const toggleAutoRenewal = async (
  userId: string,
  cancel: boolean = true,
): Promise<IToggleRenewalResponse> => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { subscription: true },
  });

  const sub = user.subscription;
  if (!sub || !sub.stripeSubscriptionId) {
    throw new AppError(400, "No active subscription found to modify.");
  }

  const stripeSub: any = await stripe.subscriptions.update(
    sub.stripeSubscriptionId,
    {
      cancel_at_period_end: cancel,
    },
  );

  const newStatus = cancel ? "canceling" : "active";
  const periodEnd = stripeSub?.current_period_end
    ? new Date(stripeSub.current_period_end * 1000)
    : sub.periodEnd;

  await prisma.subscription.update({
    where: { id: sub.id },
    data: {
      status: newStatus,
      periodEnd: periodEnd,
    },
  });

  return {
    cancelAtPeriodEnd: cancel,
    status: newStatus,
    periodEnd: periodEnd,
  };
};

const handleStripeWebhook = async (event: any) => {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      const userId = session.metadata?.userId;
      const customerId = session.customer as string;
      const subscriptionId = session.subscription as string;

      if (userId) {
        await prisma.subscription.upsert({
          where: { userId },
          create: {
            userId,
            plan: "PRO",
            status: "active",
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscriptionId,
            periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
          update: {
            plan: "PRO",
            status: "active",
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscriptionId,
            periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        });
      }
      break;
    }

    case "customer.subscription.updated": {
      const subscription = event.data.object;
      const customerId = subscription.customer as string;
      const status = subscription.status;
      const cancelAtPeriodEnd = subscription.cancel_at_period_end;
      const currentPeriodEnd = subscription.current_period_end
        ? new Date(subscription.current_period_end * 1000)
        : null;

      if (status === "canceled" || status === "unpaid") {
        await prisma.subscription.updateMany({
          where: { stripeCustomerId: customerId },
          data: {
            plan: "FREE",
            status: "canceled",
            periodEnd: null,
          },
        });
      } else if (status === "active") {
        await prisma.subscription.updateMany({
          where: { stripeCustomerId: customerId },
          data: {
            plan: "PRO",
            status: cancelAtPeriodEnd ? "canceling" : "active",
            periodEnd: currentPeriodEnd,
          },
        });
      }
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object;
      const customerId = subscription.customer as string;

      await prisma.subscription.updateMany({
        where: { stripeCustomerId: customerId },
        data: {
          plan: "FREE",
          status: "canceled",
          stripeSubscriptionId: null,
          periodEnd: null,
        },
      });
      break;
    }
  }
};

export const subscriptionService = {
  getTierLimits,
  createCheckOutSession,
  createCustomerPortalSession,
  toggleAutoRenewal,
  handleStripeWebhook,
};
