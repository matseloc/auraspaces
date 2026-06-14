const { query } = require("../db");

async function requirePremium(req, res, next) {
  if (!req.user || !req.user.id) {
    res.status(401).json({
      error: {
        code: "AUTHENTICATION_REQUIRED",
        message: "Authentication is required",
      },
    });
    return;
  }

  try {
    const result = await query(
      `
        SELECT is_premium
        FROM users
        WHERE id = $1
        LIMIT 1
      `,
      [req.user.id]
    );

    if (result.rowCount === 0) {
      res.status(401).json({
        error: {
          code: "INVALID_AUTHENTICATED_USER",
          message: "Authenticated user was not found",
        },
      });
      return;
    }

    if (!result.rows[0].is_premium) {
      res.status(403).json({
        error: {
          code: "PREMIUM_REQUIRED",
          message: "Premium access is required for this action",
        },
      });
      return;
    }

    req.user.isPremium = true;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  requirePremium,
};
