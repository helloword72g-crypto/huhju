const redis = require('../../config/redis');

const WINDOW_SECONDS = 10;
const MAX_ACTIONS = 8; // max messages/callbacks per window

/**
 * Simple sliding-window rate limiter keyed by Telegram user ID.
 * Protects against message-flood spam / bot abuse.
 */
function rateLimit() {
  return async (ctx, next) => {
    const id = ctx.from?.id;
    if (!id) return next();

    const key = `ratelimit:${id}`;
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, WINDOW_SECONDS);
    }

    if (count > MAX_ACTIONS) {
      // Silently drop rather than replying, to avoid amplifying a flood.
      return;
    }

    return next();
  };
}

module.exports = { rateLimit };
