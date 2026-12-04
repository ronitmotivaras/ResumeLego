const attempts = new Map();

export function verifyPasswordRateLimit(req, res, next) {
  const key = `${req.user?._id || 'anon'}:${req.ip}`;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 5;

  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (entry.count >= maxAttempts) {
    return res.status(429).json({
      message: 'Too many attempts, try again later',
    });
  }

  entry.count += 1;
  return next();
}
