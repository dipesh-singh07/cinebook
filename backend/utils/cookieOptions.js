/**
 * Returns consistent HTTP-only cookie configuration for JWT storage.
 */
const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  const secure = isProd && process.env.COOKIE_SECURE !== "false";
  const sameSite = process.env.COOKIE_SAMESITE || (isProd ? "none" : "lax");

  return {
    httpOnly: true,
    secure,
    sameSite,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  };
};

module.exports = getCookieOptions;
