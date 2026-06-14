const express = require("express");

const { query } = require("../db");

const router = express.Router();

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    const error = new Error("Stripe secret key is not configured");
    error.statusCode = 500;
    error.code = "STRIPE_NOT_CONFIGURED";
    throw error;
  }

  let Stripe;

  try {
    Stripe = require("stripe");
  } catch (dependencyError) {
    const error = new Error("Stripe SDK is not installed");
    error.statusCode = 500;
    error.code = "STRIPE_SDK_NOT_INSTALLED";
    throw error;
  }

  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

async function grantPremiumAccess({
  userId,
  stripeCustomerId,
  checkoutSessionId,
  subscriptionId,
}) {
  if (!userId) {
    return false;
  }

  const result = await query(
    `
      UPDATE users
      SET is_premium = true,
          premium_since = COALESCE(premium_since, now()),
          stripe_customer_id = COALESCE($2, stripe_customer_id),
          stripe_checkout_session_id = COALESCE($3, stripe_checkout_session_id),
          stripe_subscription_id = COALESCE($4, stripe_subscription_id),
          updated_at = now()
      WHERE id = $1
      RETURNING id
    `,
    [userId, stripeCustomerId || null, checkoutSessionId || null, subscriptionId || null]
  );

  return result.rowCount > 0;
}

router.post(
  "/webhooks/stripe",
  express.raw({ type: "application/json" }),
  async (req, res, next) => {
    const signature = req.get("stripe-signature");
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!endpointSecret) {
      res.status(500).json({
        error: {
          code: "STRIPE_WEBHOOK_NOT_CONFIGURED",
          message: "Stripe webhook secret is not configured",
        },
      });
      return;
    }

    if (!signature) {
      res.status(400).json({
        error: {
          code: "MISSING_STRIPE_SIGNATURE",
          message: "Stripe signature header is required",
        },
      });
      return;
    }

    let event;

    try {
      event = getStripe().webhooks.constructEvent(req.body, signature, endpointSecret);
    } catch (error) {
      res.status(400).json({
        error: {
          code: "INVALID_STRIPE_SIGNATURE",
          message: "Stripe webhook signature verification failed",
        },
      });
      return;
    }

    try {
      if (event.type === "checkout.session.completed") {
        const session = event.data.object;

        if (session.payment_status === "paid") {
          await grantPremiumAccess({
            userId: session.metadata && session.metadata.userId,
            stripeCustomerId:
              typeof session.customer === "string" ? session.customer : session.customer && session.customer.id,
            checkoutSessionId: session.id,
            subscriptionId:
              typeof session.subscription === "string"
                ? session.subscription
                : session.subscription && session.subscription.id,
          });
        }
      }

      if (event.type === "invoice.paid") {
        const invoice = event.data.object;
        const subscriptionId =
          typeof invoice.subscription === "string"
            ? invoice.subscription
            : invoice.subscription && invoice.subscription.id;
        const stripeCustomerId =
          typeof invoice.customer === "string" ? invoice.customer : invoice.customer && invoice.customer.id;

        if (stripeCustomerId) {
          await query(
            `
              UPDATE users
              SET is_premium = true,
                  premium_since = COALESCE(premium_since, now()),
                  stripe_subscription_id = COALESCE($2, stripe_subscription_id),
                  updated_at = now()
              WHERE stripe_customer_id = $1
            `,
            [stripeCustomerId, subscriptionId || null]
          );
        }
      }

      res.status(200).json({ received: true });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
