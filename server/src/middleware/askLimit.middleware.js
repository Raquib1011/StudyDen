const { rateLimit } = require("express-rate-limit");

// The AI's free plan is shared by everyone, so no single user may use it up.
// Use after requireAuth. Counts are kept in memory and reset on restart.
module.exports = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.user.id,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "You have asked a lot of questions. Please try again in an hour." },
});
