\
const test = require('node:test');
const assert = require('node:assert/strict');

const cacheService = require('../services/cacheService');

const {
  generateTutorReply,
  buildTutorSystemPrompt,
  inferTopicFromPrompt,
} = require('../services/aiService');

const {
  validateRegister,
  validateChatMessage,
  validateRating,
} = require('../middleware/validate');

// Mock Express response object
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

// Test 1: Detect common academic subjects
test('inferTopicFromPrompt detects common academic subjects', () => {
  assert.equal(
    inferTopicFromPrompt('Explain derivatives in calculus'),
    'Mathematics'
  );

  assert.equal(
    inferTopicFromPrompt('How does binary search work in Python?'),
    'Computer Science'
  );

  assert.equal(
    inferTopicFromPrompt('What is photosynthesis in plant cells?'),
    'Biology'
  );

  assert.equal(
    inferTopicFromPrompt('Tell me a study tip'),
    'General Studies'
  );
});

// Test 2: Generate tutor system prompt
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

// Test 3: Cache repeated conceptual queries
test('generateTutorReply caches repeated single-turn conceptual queries', async () => {
  cacheService.clear();

  const options = {
    prompt: 'What is Newton second law of motion?',
    history: [],
    category: 'concept',
    subject: 'Physics',
    userPreferences: {
      difficultyLevel: 'beginner',
      learningStyle: 'step_by_step',
    },
  };

  const first = await generateTutorReply(options);

  // First response should not come from cache
  assert.equal(first.cached, false);

  // Ensure the tutor generated a valid response
  assert.ok(
    typeof first.content === 'string' && first.content.length > 40,
    'Tutor response should contain meaningful content'
  );

  const second = await generateTutorReply(options);

  // Second identical request should come from cache
  assert.equal(second.cached, true);

  // Cached response should match the original response
  assert.equal(second.content, first.content);
});

// Test 4: Validate registration, chat, and rating inputs
test('validation middleware rejects invalid payloads cleanly', () => {
  let registerNextCalled = false;

  const badRegisterRes = createMockRes();

  validateRegister(
    {
      body: {
        name: 'A',
        email: 'bad',
        password: '123',
      },
    },
    badRegisterRes,
    () => {
      registerNextCalled = true;
    }
  );

  assert.equal(registerNextCalled, false);
  assert.equal(badRegisterRes.statusCode, 400);

  // Valid chat message should pass validation
  let chatNextCalled = false;

  const goodChatRes = createMockRes();

  validateChatMessage(
    {
      body: {
        content: 'Explain recursion',
        category: 'coding',
      },
    },
    goodChatRes,
    () => {
      chatNextCalled = true;
    }
  );

  assert.equal(chatNextCalled, true);

  // Invalid rating should be rejected
  let ratingNextCalled = false;

  const badRatingRes = createMockRes();

  validateRating(
    {
      body: {
        score: 9,
      },
    },
    badRatingRes,
    () => {
      ratingNextCalled = true;
    }
  );

  assert.equal(ratingNextCalled, false);
  assert.equal(badRatingRes.statusCode, 400);
});
