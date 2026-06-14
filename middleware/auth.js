const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function requireAuth(req, res, next) {
  const userIdHeader = process.env.AUTH_USER_ID_HEADER || "x-user-id";
  const userId = req.get(userIdHeader) || process.env.DEV_AUTH_USER_ID;

  if (!userId) {
    res.status(401).json({
      error: {
        code: "AUTHENTICATION_REQUIRED",
        message: "Authentication is required",
      },
    });
    return;
  }

  if (!isUuid(userId)) {
    res.status(401).json({
      error: {
        code: "INVALID_AUTHENTICATED_USER",
        message: "Authenticated user id is invalid",
      },
    });
    return;
  }

  req.user = { id: userId };
  next();
}

module.exports = {
  isUuid,
  requireAuth,
};
