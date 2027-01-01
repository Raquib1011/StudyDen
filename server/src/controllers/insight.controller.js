const { createHash } = require("node:crypto");
const mongoose = require("mongoose");
const Spot = require("../models/Spot");
const SpotInsight = require("../models/SpotInsight");
const SpotReview = require("../models/SpotReview");
const llm = require("../services/llm.service");
const { getAnalytics } = require("../services/spotAnalytics.service");
const {
  PROMPT_VERSION,
  answerQuestion,
  createInsights,
} = require("../services/reviewAssistant.service");

const MIN_REVIEWS = 2;
const MAX_REVIEWS = 30;
const QUESTION_LENGTH = { min: 3, max: 200 };

// Loads a spot with its newest written reviews, or null if it does not exist.
async function loadSpot(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  const spot = await Spot.findById(id).select("title").lean();
  if (!spot) return null;

  const reviews = await SpotReview.find({ spot: id, reviewText: { $regex: /\S/ } })
    .select("rating reviewText user updatedAt")
    .populate("user", "name")
    .sort({ createdAt: -1 })
    .limit(MAX_REVIEWS)
    .lean();

  return {
    id,
    title: spot.title,
    reviews: reviews.map((review) => ({
      id: review._id.toString(),
      rating: review.rating,
      text: review.reviewText,
      author: review.user?.name || "Unknown",
      updatedAt: review.updatedAt,
    })),
  };
}

const getFingerprint = ({ title, reviews }) =>
  createHash("sha256")
    .update(
      JSON.stringify([
        PROMPT_VERSION,
        llm.getModel(),
        title,
        reviews.map((review) => [review.id, review.updatedAt]),
      ])
    )
    .digest("hex");

// Replaces review ids with what the page needs to show and link to them. The
// author's name is added here, so it is never sent to the AI.
const withReviews = ({ text, sources }, reviews) => ({
  text,
  sources: sources
    .map((id) => reviews.find((review) => review.id === id.toString()))
    .filter(Boolean)
    .map(({ id, author, rating }) => ({ id, author, rating })),
});

// Visitors who open the same page at the same moment share one AI request.
const running = new Map();

async function getOrCreateInsights(spot) {
  const fingerprint = getFingerprint(spot);
  const saved = await SpotInsight.findOne({ spot: spot.id, fingerprint }).lean();
  if (saved) return saved;

  if (!running.has(fingerprint)) {
    const create = async () => {
      const insights = await createInsights(spot);
      await SpotInsight.updateOne({ spot: spot.id }, { fingerprint, ...insights }, { upsert: true });
      return insights;
    };
    running.set(fingerprint, create().finally(() => running.delete(fingerprint)));
  }
  return running.get(fingerprint);
}

function handleError(err, res, next) {
  if (!(err instanceof llm.LlmError)) return next(err);
  console.error(err.message);
  return res.status(503).json({ message: "AI is not available right now. Please try again later." });
}

exports.getInsights = async (req, res, next) => {
  try {
    const spot = await loadSpot(req.params.id);
    if (!spot) return res.status(404).json({ message: "Spot not found" });
    if (!llm.isConfigured()) return res.json({ status: "disabled" });
    if (spot.reviews.length < MIN_REVIEWS) {
      return res.json({ status: "not_enough_reviews", minReviews: MIN_REVIEWS });
    }

    const insights = await getOrCreateInsights(spot);
    res.json({
      status: "ready",
      reviewCount: spot.reviews.length,
      summary: withReviews(insights.summary, spot.reviews),
      pros: insights.pros.map((point) => withReviews(point, spot.reviews)),
      cons: insights.cons.map((point) => withReviews(point, spot.reviews)),
    });
  } catch (err) {
    handleError(err, res, next);
  }
};

exports.askAboutSpot = async (req, res, next) => {
  try {
    const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
    if (question.length < QUESTION_LENGTH.min || question.length > QUESTION_LENGTH.max) {
      return res.status(400).json({
        message: `Your question must be ${QUESTION_LENGTH.min} to ${QUESTION_LENGTH.max} characters long`,
      });
    }

    const spot = await loadSpot(req.params.id);
    if (!spot) return res.status(404).json({ message: "Spot not found" });
    if (!llm.isConfigured()) {
      return res.status(503).json({ message: "AI is not set up on this server" });
    }

    const analytics = await getAnalytics(spot.id);
    const checkIns = analytics.totalCheckIns > 0 ? analytics : null;
    // With no data there is nothing to answer from, so save the request.
    if (spot.reviews.length === 0 && !checkIns) return res.json({ answered: false });

    const answer = await answerQuestion(spot, checkIns, question);
    res.json(answer.answered ? { ...answer, ...withReviews(answer, spot.reviews) } : answer);
  } catch (err) {
    handleError(err, res, next);
  }
};
