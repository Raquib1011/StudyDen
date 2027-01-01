import { useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { spotApi } from "../../services/spot";

// Moves to the review behind an AI statement, so readers can check it.
function showReview(id) {
  const review = document.getElementById(`review-${id}`);
  review?.scrollIntoView({ behavior: "smooth", block: "center" });
  review?.focus({ preventScroll: true });
}

function Sources({ sources }) {
  return (
    <span className="inline-flex flex-wrap gap-1 align-middle">
      {sources.map((source) => (
        <button
          key={source.id}
          type="button"
          onClick={() => showReview(source.id)}
          aria-label={`Show review by ${source.author}`}
          className="px-2 py-0.5 rounded-full bg-gray-100 text-xs text-gray-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
        >
          {source.author.split(" ")[0]} {source.rating}★
        </button>
      ))}
    </span>
  );
}

function Points({ title, points, emptyText }) {
  return (
    <section>
      <h4 className="text-sm font-semibold text-gray-900 mb-2">{title}</h4>
      {points.length > 0 ? (
        <ul className="space-y-2">
          {points.map((point) => (
            <li key={point.text} className="text-sm text-gray-700">
              {point.text} <Sources sources={point.sources} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-500">{emptyText}</p>
      )}
    </section>
  );
}

function AskForm({ spotId }) {
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAsking(true);
    setAnswer(null);
    setError("");
    try {
      setAnswer(await spotApi.askAboutSpot(spotId, question));
    } catch (err) {
      setError(err.message || "Could not get an answer");
    } finally {
      setAsking(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-gray-200 pt-4">
      <label htmlFor="spot-question" className="block text-sm font-semibold text-gray-900 mb-2">
        Ask about this spot
      </label>
      <div className="flex gap-2">
        <input
          id="spot-question"
          type="text"
          required
          minLength={3}
          maxLength={200}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Is it quiet enough for exams?"
          className="min-w-0 flex-1"
        />
        <Button type="submit" disabled={asking}>
          {asking ? "Asking..." : "Ask"}
        </Button>
      </div>

      <div aria-live="polite" className="mt-3 text-sm">
        {error && <p className="text-red-600">{error}</p>}
        {answer?.answered === false && (
          <p className="text-gray-500">The reviews and check-ins don&apos;t mention that yet.</p>
        )}
        {answer?.answered && (
          <p className="text-gray-700">
            {answer.text} <Sources sources={answer.sources} />
            {answer.usesCheckIns && (
              <span className="text-xs text-gray-500"> Based on check-ins.</span>
            )}
          </p>
        )}
      </div>
    </form>
  );
}

// Loads once. Give it a new `key` to start again, for example after a new review.
export default function SpotInsights({ spotId }) {
  const [insights, setInsights] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    spotApi
      .getInsights(spotId)
      .then((data) => current && setInsights(data))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [spotId]);

  if (insights?.status === "disabled") return null;

  return (
    <Card className="p-6 mb-6">
      <section aria-labelledby="insights-title" className="space-y-4">
        <h3 id="insights-title" className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <Sparkles size={18} className="text-blue-600" aria-hidden="true" />
          Review insights
        </h3>

        {!insights && !failed && (
          <p className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            Reading the reviews...
          </p>
        )}
        {failed && (
          <p className="text-sm text-gray-500">
            Insights are not available right now. You can still read the reviews below.
          </p>
        )}
        {insights?.status === "not_enough_reviews" && (
          <p className="text-sm text-gray-500">
            Insights appear once a spot has {insights.minReviews} written reviews.
          </p>
        )}
        {insights?.status === "ready" && (
          <>
            <p className="text-sm text-gray-700 leading-6">{insights.summary.text}</p>
            <Points title="What students like" points={insights.pros} emptyText="Nothing stands out yet." />
            <Points title="What to watch out for" points={insights.cons} emptyText="No complaints so far." />
            <p className="text-xs text-gray-500">
              Written by AI from {insights.reviewCount} reviews. It can make mistakes, so check the
              linked reviews.
            </p>
          </>
        )}

        <AskForm spotId={spotId} />
      </section>
    </Card>
  );
}
