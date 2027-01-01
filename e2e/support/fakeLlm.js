import { createServer } from 'node:http';

// Stands in for the real AI (Gemini), so tests are free, repeatable and need no
// key. StudyDen's own AI code runs for real: prompts, checks and saving.
// It also misbehaves on purpose, because a real model sometimes does.
const calls = {}; // number of insight requests per spot title

const answers = {
  review_insights: ({ spot, reviews }) => {
    calls[spot] = (calls[spot] || 0) + 1;
    const points = (keep) =>
      reviews.filter(keep).map(({ text, number }) => ({ text, sources: [number] }));
    return {
      summary: { text: `Summary of ${reviews.length} reviews.`, sources: [1] },
      pros: [
        ...points(({ rating }) => rating >= 4),
        { text: 'Invented: free pizza every day', sources: [99] }, // no such review
        { text: 'Invented: open all night', sources: [] },
      ],
      cons: points(({ rating }) => rating <= 2),
    };
  },
  review_answer: ({ question, reviews, checkIns }) => {
    const reply = { answered: true, text: '', sources: [], usesCheckIns: false };
    if (/wifi/i.test(question)) {
      const review = reviews.find(({ text }) => /wifi/i.test(text));
      return { ...reply, text: 'Students say the WiFi is fast.', sources: [review.number] };
    }
    if (/crowded/i.test(question)) {
      return { ...reply, text: `Crowd is ${checkIns.averageCrowdLabel}.`, usesCheckIns: true };
    }
    if (/pizza/i.test(question)) return { ...reply, text: 'Yes, free pizza!', sources: [99] };
    return { ...reply, answered: false };
  },
};

createServer((req, res) => {
  const send = (status, body) =>
    res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));

  if (req.method === 'GET') return send(200, calls);

  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    const { messages, response_format: format } = JSON.parse(body);
    if (body.includes('AI-IS-DOWN')) return send(503, {});
    const answer = answers[format.json_schema.name](JSON.parse(messages.at(-1).content));
    send(200, { choices: [{ message: { content: JSON.stringify(answer) } }] });
  });
}).listen(process.env.PORT);
