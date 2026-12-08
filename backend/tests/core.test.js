const test = require('node:test');
const assert = require('node:assert/strict');

const cacheService = require('../services/cacheService');
const {
  generateTutorReply,
  buildTutorSystemPrompt,
  inferTopicFromPrompt,
  trySolveArithmetic,
} = require('../services/aiService');
const {
  validateRegister,
  validateChatMessage,
  validateRating,
} = require('../middleware/validate');

function createMockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.payload = data;
      return this;
    },
  };
}

test('inferTopicFromPrompt detects common academic subjects', () => {
  assert.equal(inferTopicFromPrompt('Explain derivatives in calculus'), 'Mathematics');
  assert.equal(inferTopicFromPrompt('How does binary search work in Python?'), 'Computer Science');
  assert.equal(inferTopicFromPrompt('What is photosynthesis in plant cells?'), 'Biology');
  assert.equal(inferTopicFromPrompt('Who was the first king of chola dynasty?'), 'History');
  assert.equal(inferTopicFromPrompt('Tell me a study tip'), 'General Studies');
});

test('trySolveArithmetic evaluates safe math expressions', () => {
  assert.deepEqual(trySolveArithmetic('what is (12 + 8) * 3 / 2?'), {
    expression: '(12 + 8) * 3 / 2',
    result: 30,
  });
  assert.equal(trySolveArithmetic('process.exit(1)'), null);
});

test('buildTutorSystemPrompt embeds tutor name, mode, and learning style', () => {
  const prompt = buildTutorSystemPrompt({
    chatbotName: 'Prof. Ada',
    category: 'coding',
    subject: 'Computer Science',
    difficultyLevel: 'advanced',
    learningStyle: 'socratic',
  });
  assert.match(prompt, /Prof\. Ada/);
  assert.match(prompt, /Computer Science/);
  assert.match(prompt, /advanced/);
  assert.match(prompt, /guiding questions/i);
});

test('generateTutorReply answers Chola dynasty & caches repeated conceptual queries', async () => {
  cacheService.clear();
  const chola = await generateTutorReply({
    prompt: 'who was the first king of chola dynasty',
    history: [],
    category: 'concept',
    subject: 'History',
    skipExternalLookup: true,
  });
  assert.match(chola.content, /Vijayalaya Chola/i);

  const first = await generateTutorReply({
    prompt: 'What is Newton second law of motion?',
    history: [],
    category: 'concept',
    subject: 'Physics',
    userPreferences: { difficultyLevel: 'beginner', learningStyle: 'step_by_step' },
    skipExternalLookup: true,
  });
  assert.equal(first.cached, false);
  assert.equal(first.mode, 'builtin_tutor');
  assert.match(first.content, /F = ma/);

  const second = await generateTutorReply({
    prompt: 'What is Newton second law of motion?',
    history: [],
    category: 'concept',
    subject: 'Physics',
    userPreferences: { difficultyLevel: 'beginner', learningStyle: 'step_by_step' },
    skipExternalLookup: true,
  });
  assert.equal(second.cached, true);
  assert.equal(second.content, first.content);
});

test('validation middleware rejects invalid payloads cleanly', () => {
  let nextCalled = false;
  const badRes = createMockRes();
  validateRegister({ body: { name: 'A', email: 'bad', password: '123' } }, badRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(badRes.statusCode, 400);

  const goodRes = createMockRes();
  validateChatMessage({ body: { content: 'Explain recursion', category: 'coding' } }, goodRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);

  const badRatingRes = createMockRes();
  let ratingNext = false;
  validateRating({ body: { score: 9 } }, badRatingRes, () => {
    ratingNext = true;
  });
  assert.equal(ratingNext, false);
  assert.equal(badRatingRes.statusCode, 400);
});