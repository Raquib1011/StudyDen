const mongoose = require("mongoose");

const pointSchema = new mongoose.Schema(
  { text: String, sources: [{ type: mongoose.Schema.Types.ObjectId, ref: "SpotReview" }] },
  { _id: false }
);

// The last AI insights for a spot. They are reused while `fingerprint` matches,
// which means the reviews, the prompt and the model are all unchanged.
const spotInsightSchema = new mongoose.Schema(
  {
    spot: { type: mongoose.Schema.Types.ObjectId, ref: "Spot", required: true, unique: true },
    fingerprint: { type: String, required: true },
    summary: pointSchema,
    pros: [pointSchema],
    cons: [pointSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("SpotInsight", spotInsightSchema);
