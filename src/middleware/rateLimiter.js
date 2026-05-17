import RULES from "../config/rateLimiterRules.js"
import VALID_TIERS from "../constants/tiers.js"
import store from "../store/memoryStore.js"
import getClientIdentifier from "../utils/getClientIdentifier.js"

const rateLimiter=(req , res , next)=>{
   let tier = req.headers["x-user-tier"];
   if (tier) {
     tier = tier.toLowerCase();
   }

   if(!VALID_TIERS.includes(tier)){
     tier="free"
   }

   const endpoint= req.endpointType;
   const rule= RULES[tier][endpoint];

   const limit= rule.limit;
   const windowSeconds = rule.window;

   const userIdentifier = getClientIdentifier(req);

   const key = `${userIdentifier}:${tier}:${endpoint}`;

  const currentTime = Date.now();

  let userData = store.get(key);
  console.log(`[rateLimiter] key: ${key}, userData: ${JSON.stringify(userData)}, store size: ${store.size}, store keys: ${JSON.stringify([...store.keys()])}`);

  if (!userData) {
    userData = {
      count: 0,
      windowStart: currentTime,
    };

    store.set(key, userData);
  }

  const elapsedTime =
    (currentTime - userData.windowStart) / 1000;

  if (elapsedTime >= windowSeconds) {
    userData.count = 0;
    userData.windowStart = currentTime;
  }

  if (userData.count >= limit) {
    const retryAfter = Math.max(
      0,
      Math.ceil(windowSeconds - elapsedTime)
    );

    return res.status(429).json({
      error: "rate_limit_exceeded",
      limit: limit,
      window_seconds: windowSeconds,
      retry_after_seconds: retryAfter,
    });
  }

  userData.count += 1;

  const remaining = limit - userData.count;

  const resetTime = Math.max(
    0,
    Math.ceil(windowSeconds - elapsedTime)
  );

  res.set({
    "X-RateLimit-Limit": limit,
    "X-RateLimit-Remaining": remaining,
    "X-RateLimit-Reset": resetTime,
  });

  store.set(key, userData);

  next();
};

export default rateLimiter;