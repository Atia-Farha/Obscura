import express from "express";
import { auth } from "../../middleware/authUser";
import { subscriptionController } from "./subscription.controller";

const router = express.Router();

router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  subscriptionController.handleWebhook
);

// Protected routes (Requires logged in user)
router.get("/tier", auth(), subscriptionController.getMyTier);
router.post("/checkout", auth(), subscriptionController.createCheckoutSession);
router.post("/portal", auth(), subscriptionController.createPortalSession);

export const subscriptionRouter = router;