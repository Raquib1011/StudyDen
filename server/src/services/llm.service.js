const axios = require("axios");

// Talks to a large language model through the OpenAI-compatible format, which
// Gemini, Groq and many others support. Switching provider only needs new
// LLM_* values in .env.
const getConfig = () => ({
  apiKey: process.env.LLM_API_KEY,
  baseUrl: process.env.LLM_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai",
  model: process.env.LLM_MODEL || "gemini-3.5-flash-lite",
});

const TIMEOUT_MS = 30000;
const RETRY_DELAY_MS = 1000;

class LlmError extends Error {}

const isConfigured = () => Boolean(getConfig().apiKey);
const getModel = () => getConfig().model;

// Asks for an answer that follows a JSON schema and returns the parsed object.
// The schema fixes the shape only: callers must still check the content.
async function generateJson({ name, schema, system, input }) {
  const { apiKey, baseUrl, model } = getConfig();

  const send = () =>
    axios.post(
      `${baseUrl}/chat/completions`,
      {
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify(input) },
        ],
        response_format: { type: "json_schema", json_schema: { name, strict: true, schema } },
      },
      { headers: { Authorization: `Bearer ${apiKey}` }, timeout: TIMEOUT_MS }
    );

  let response;
  try {
    response = await send().catch(async (err) => {
      // Free models are sometimes overloaded for a moment, so try once more.
      if (err.response?.status !== 503) throw err;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      return send();
    });
  } catch (err) {
    // Never log the whole error: it contains the API key.
    throw new LlmError(`LLM request failed: ${err.response?.status || err.code || "unknown"}`);
  }

  try {
    return JSON.parse(response.data.choices[0].message.content);
  } catch {
    throw new LlmError("LLM answer was not valid JSON");
  }
}

module.exports = { generateJson, getModel, isConfigured, LlmError };
