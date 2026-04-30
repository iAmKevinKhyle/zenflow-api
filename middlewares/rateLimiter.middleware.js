import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const rateLimitResponse = {
  status: 429,
  message: "Too many requests, please try again later.",
};

const generateKey = (req) => {
  if (req.user && req.user._id) {
    return `user:${req.user._id.toString()}`;
  }
  return `ip:${ipKeyGenerator(req.ip)}`;
};

const rateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,

  keyGenerator: generateKey,

  handler: (req, res, next, options) => {
    console.warn("Rate limit exceeded:", {
      key: generateKey(req),
      path: req.originalUrl,
      ip: req.ip,
    });

    res.status(options.statusCode).json(rateLimitResponse);
  },

  standardHeaders: true,
  legacyHeaders: false,

  skip: (req) => {
    return req.user?.role?.toLowerCase() === "admin"; // adjust as needed
  },
});

const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,

  keyGenerator: (req) => ipKeyGenerator(req.ip), // explicit

  handler: (req, res, next, options) => {
    console.warn("Auth rate limit exceeded:", {
      ip: req.ip,
      path: req.originalUrl,
    });

    res.status(options.statusCode).json(rateLimitResponse);
  },

  standardHeaders: true,
  legacyHeaders: false,
});

export { rateLimiter, authLimiter };