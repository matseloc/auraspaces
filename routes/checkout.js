const express = require("express");

const { query } = require("../db");
const { requireAuth } = require("../middleware/auth");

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

function requireEnv(name) {
  const value = process.env[name];

  if (!value) {
    const error = new Error(`${name} is not configured`);
    error.statusCode = 500;
    error.code = "SERVER_CONFIGURATION_ERROR";
    throw error;
  }

  return value;
}

router.post("/checkout/session", requireAuth, async (req, res, next) => {
  try {
    const stripe = getStripe();
    const priceId = requireEnv("STRIPE_PREMIUM_PRICE_ID");
    const successUrl = requireEnv("STRIPE_CHECKOUT_SUCCESS_URL");
    const cancelUrl = requireEnv("STRIPE_CHECKOUT_CANCEL_URL");
    const checkoutMode = process.env.STRIPE_CHECKOUT_MODE || "payment";

    const userResult = await query(
      `
        SELECT email, stripe_customer_id
        FROM users
        WHERE id = $1
        LIMIT 1
      `,
      [req.user.id]
    );

    if (userResult.rowCount === 0) {
      res.status(401).json({
        error: {
          code: "INVALID_AUTHENTICATED_USER",
          message: "Authenticated user was not found",
        },
      });
      return;
    }

    const user = userResult.rows[0];
    const sessionConfig = {
      mode: checkoutMode,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: req.user.id,
      metadata: {
        userId: req.user.id,
        product: "auraspaces_premium",
      },
      allow_promotion_codes: process.env.STRIPE_ALLOW_PROMOTION_CODES === "true",
    };

    if (user.stripe_customer_id) {
      sessionConfig.customer = user.stripe_customer_id;
    } else {
      sessionConfig.customer_email = user.email;
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    res.status(201).json({
      data: {
        id: session.id,
        url: session.url,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
