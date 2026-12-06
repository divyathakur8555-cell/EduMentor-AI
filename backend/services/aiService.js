
const env = require('../config/env');
const cacheService = require('./cacheService');

let openAiClient = null;

// Initialize OpenAI only when an API key is configured.
if (env.openAiApiKey && env.openAiApiKey.trim()) {
  try {
    const OpenAI = require('openai');

    openAiClient = new OpenAI({
      apiKey: env.openAiApiKey.trim(),
      timeout: 25000,
      maxRetries: 1,
    });

    console.log('[AI Service] OpenAI client initialized.');
  } catch (err) {
    console.error(
      '[AI Service] OpenAI initialization failed:',
      err.message
    );
  }
} else {
  console.warn(
    '[AI Service] OPENAI_API_KEY is missing. Using Built-in Tutor Mode.'
  );
}

const CATEGORY_DIRECTIVES = {
  concept:
    'Explain core concepts clearly from first principles using analogies, key takeaways, and a quick check-for-understanding question.',

  problem_solver:
    'Guide the learner step by step through solving the problem, showing intermediate reasoning and highlighting common pitfalls.',

  quiz:
    'Generate targeted practice questions or interactive mini-quizzes with hints before revealing final answers.',

  exam_prep:
    'Structure a high-yield revision summary, key formulas/facts, memory hooks, and likely exam traps.',

  coding:
    'Act as a computer science and programming tutor: explain algorithms cleanly, provide runnable code examples, and analyze time/space complexity.',

  casual:
    'Maintain a warm, encouraging study-buddy tone while keeping explanations accurate and curiosity-driven.',
};

const LEARNING_STYLE_DIRECTIVES = {
  step_by_step:
    'Break explanations into numbered sequential steps.',

  visual:
    'Use structured ASCII diagrams, tables, and vivid mental imagery.',

  concise:
    'Be crisp, high-signal, and bullet-driven without unnecessary filler.',

  socratic:
    'Ask guiding questions that nudge the student to discover the insight themselves.',
};

function buildTutorSystemPrompt({
  chatbotName,
  category,
  subject,
  difficultyLevel,
  learningStyle,
}) {
  return [
    `You are ${chatbotName || 'EduMentor AI'}, an adaptive, patient, and expert educational tutor.`,

    `Active Subject: ${subject || 'General Studies'}.`,

    `Tutoring Mode: ${category || 'concept'} — ${
      CATEGORY_DIRECTIVES[category] || CATEGORY_DIRECTIVES.concept
    }`,

    `Target Level: ${
      difficultyLevel || 'intermediate'
    } (calibrate vocabulary and depth accordingly).`,

    `Pedagogical Style: ${
      LEARNING_STYLE_DIRECTIVES[learningStyle] ||
      LEARNING_STYLE_DIRECTIVES.step_by_step
    }`,

    'Format responses in clean Markdown with headings, bullet points, or fenced code blocks where helpful.',

    'Always provide accurate, specific answers. Do not invent facts. Encourage active recall and verify understanding at the end.',
  ].join('\n');
}

function generateBuiltInTutorResponse({
  prompt,
  category,
  subject,
  difficultyLevel,
  learningStyle,
  chatbotName,
}) {
  const cleanPrompt = prompt.trim();

  const tutor = chatbotName || 'EduMentor AI';

  const topic =
    subject && subject !== 'General'
      ? subject
      : inferTopicFromPrompt(cleanPrompt);

  if (category === 'quiz') {
    return [
      `### ${tutor} — Practice Quiz (${topic} · ${difficultyLevel})`,

      `Here is a 3-question mini-quiz tailored to **"${cleanPrompt}"**:`,

      '',

      '**Question 1 (Concept Check):** What is the foundational principle behind this topic?',

      '- A) Memorizing isolated facts without context',
      '- B) Connecting underlying rules to solve novel variations',
      '- C) Skipping base assumptions',

      '',

      '**Question 2 (Application):** How would you test or verify a solution involving this topic?',

      '- *Hint:* Check boundary cases or plug your result back into the original condition.',

      '',

      '**Question 3 (Reflection):** Explain this topic in one sentence as if teaching a classmate.',

      '',

      '> Reply with your answers and I will grade them and explain each step!',
    ].join('\n');
  }

  if (category === 'problem_solver') {
    return [
      `### ${tutor} — Step-by-Step Walkthrough (${topic})`,

      `Let's break down **"${cleanPrompt}"** systematically at an **${difficultyLevel}** level:`,

      '',

      '1. **Identify What Is Given & Unknown:** Clarify the inputs, constraints, and target outcome.',

      '2. **Choose the Core Principle / Formula:** Select the rule or theorem that links the given quantities to the goal.',

      '3. **Execute Step by Step:** Work one transformation at a time and keep units or types consistent.',

      '4. **Sanity Check:** Verify the result and whether it makes intuitive sense.',

      '',

      `💡 Share your attempt or values and we'll solve it together.`,
    ].join('\n');
  }

  if (category === 'coding') {
    return [
      `### ${tutor} — Code & CS Tutor (${difficultyLevel})`,

      `Let's examine **"${cleanPrompt}"** with a clean mental model and example:`,

      '',

      '```javascript',

      '// Illustrative pattern for structured problem solving',

      'function studyExample(input) {',

      '  if (!input) return null;',

      '  return input;',

      '}',

      '```',

      '',

      '- **Time Complexity:** Analyze the number of operations.',
      '- **Common Pitfall:** Remember empty/null inputs and off-by-one errors.',

      '',

      'Share your programming language or code for line-by-line feedback!',
    ].join('\n');
  }

  if (category === 'exam_prep') {
    return [
      `### ${tutor} — High-Yield Exam Prep (${topic})`,

      `Focused revision sheet for **"${cleanPrompt}"**:`,

      '',

      '- **Core Definition:** Summarize the idea in one crisp, testable sentence.',

      '- **Key Mechanism:** Understand why it happens, not just what happens.',

      '- **Common Exam Trap:** Watch for exceptions and subtle conditions.',

      '- **Active Recall Prompt:** Write down three important facts from memory.',

      '',

      'Would you like flashcards or timed practice questions next?',
    ].join('\n');
  }

  const styleNote =
    learningStyle === 'socratic'
      ? 'Before we dive deeper: what part of this idea already feels intuitive to you, and where does it feel fuzzy?'
      : 'Quick check: try summarizing the core idea in your own words, or ask me for a worked example!';

  return [
    `### ${tutor} — ${topic} Guide (${difficultyLevel})`,

    `Great question about **"${cleanPrompt}"**! Here is a structured breakdown:`,

    '',

    '1. **Big Picture:** Connect the concept to a real-world analogy and understand why it exists.',

    '2. **Core Mechanism:** Focus on the main building blocks and how they connect.',

    '3. **Example in Practice:** Apply the rule to a small, concrete case.',

    '',

    `> **Next Step:** ${styleNote}`,

    '',

    '_Note: Running in Built-in Tutor Mode. Check your OpenAI API configuration for live GPT responses._',
  ].join('\n');
}

function inferTopicFromPrompt(text) {
  const lower = text.toLowerCase();

  if (/(calculus|algebra|derivative|integral|equation|matrix|probability|math)/.test(lower)) {
    return 'Mathematics';
  }

  if (/(code|javascript|python|react|algorithm|binary|recursion|sql|api)/.test(lower)) {
    return 'Computer Science';
  }

  if (/(physics|newton|quantum|velocity|energy|circuit|thermodynamics)/.test(lower)) {
    return 'Physics';
  }

  if (/(cell|dna|biology|photosynthesis|evolution|enzyme)/.test(lower)) {
    return 'Biology';
  }

  if (/(chemistry|molecule|acid|atom|reaction|periodic)/.test(lower)) {
    return 'Chemistry';
  }

  if (/(history|war|revolution|empire|constitution|chola|dynasty|king)/.test(lower)) {
    return 'History';
  }

  if (/(economics|inflation|supply|demand|gdp|interest)/.test(lower)) {
    return 'Economics';
  }

  return 'General Studies';
}

/**
 * Generates an AI tutor reply using OpenAI when configured.
 * Falls back to the built-in tutor if the API request fails.
 */
async function generateTutorReply({
  prompt,
  history = [],
  userPreferences = {},
  category = 'concept',
  subject = 'General',
}) {
  const startedAt = Date.now();

  const difficultyLevel =
    userPreferences.difficultyLevel || 'intermediate';

  const learningStyle =
    userPreferences.learningStyle || 'step_by_step';

  const chatbotName =
    userPreferences.chatbotName || 'EduMentor AI';

  // Separate OpenAI and Built-in Tutor cache entries.
  const cacheKey = cacheService.buildKey({
  prompt,
  category,
  subject,
  difficultyLevel,
  learningStyle,
  chatbotName,
  provider: openAiClient ? 'openai' : 'builtin',
  model: env.openAiModel,
});

  // Only cache suitable single-turn conceptual and exam-prep requests.
  const isCacheable =
    history.length <= 1 &&
    (category === 'concept' || category === 'exam_prep');

  if (isCacheable) {
    try {
      const cached = cacheService.get(cacheKey);

      if (cached) {
        console.log('[AI Service] Returning cached response.');

        return {
          ...cached,
          cached: true,
          responseTimeMs: Math.max(1, Date.now() - startedAt),
        };
      }
    } catch (err) {
      console.warn('[AI Service] Cache read failed:', err.message);
    }
  }

  let content = '';
  let model = 'builtin-tutor-v1';
  let tokensUsed = 0;
  let mode = 'builtin_tutor';

  if (openAiClient) {
    try {
      console.log('[AI Service] Sending request to OpenAI...');

      const systemPrompt = buildTutorSystemPrompt({
        chatbotName,
        category,
        subject,
        difficultyLevel,
        learningStyle,
      });

      const messages = [
        {
          role: 'system',
          content: systemPrompt,
        },

        ...history.slice(-10).map((msg) => ({
          role: msg.sender === 'ai' ? 'assistant' : 'user',
          content: msg.content,
        })),

        {
          role: 'user',
          content: prompt,
        },
      ];

      const completion =
        await openAiClient.chat.completions.create({
          model: env.openAiModel,
          messages,
          temperature:
            category === 'quiz' || category === 'casual'
              ? 0.7
              : 0.4,
          max_tokens: 900,
        });

      const generatedContent =
        completion.choices?.[0]?.message?.content?.trim();

      if (!generatedContent) {
        throw new Error('OpenAI returned an empty response.');
      }

      content = generatedContent;

      model = completion.model || env.openAiModel;

      tokensUsed = completion.usage?.total_tokens || 0;

      mode = 'openai';

      console.log('[AI Service] OpenAI response generated successfully.');
    } catch (err) {
      console.error('[AI Service] OpenAI request failed:', {
        message: err.message,
        status: err.status,
        code: err.code,
        type: err.type,
      });

      // Fall back without pretending the response came from OpenAI.
      content = generateBuiltInTutorResponse({
        prompt,
        category,
        subject,
        difficultyLevel,
        learningStyle,
        chatbotName,
      });

      model = 'builtin-tutor-v1';
      tokensUsed = 0;
      mode = 'builtin_tutor';
    }
  } else {
    console.warn(
      '[AI Service] OpenAI client unavailable. Using Built-in Tutor Mode.'
    );

    content = generateBuiltInTutorResponse({
      prompt,
      category,
      subject,
      difficultyLevel,
      learningStyle,
      chatbotName,
    });
  }

  const result = {
    content,
    model,
    tokensUsed,
    mode,
    cached: false,
    responseTimeMs: Math.max(1, Date.now() - startedAt),
  };

  // Cache successful OpenAI responses only.
  // Built-in responses are cached only when OpenAI is not configured.
  if (
    isCacheable &&
    content &&
    (!openAiClient || mode === 'openai')
  ) {
    try {
      cacheService.set(cacheKey, {
        content: result.content,
        model: result.model,
        tokensUsed: result.tokensUsed,
        mode: result.mode,
      });
    } catch (err) {
      console.warn('[AI Service] Cache write failed:', err.message);
    }
  }

  return result;
}

module.exports = {
  generateTutorReply,
  buildTutorSystemPrompt,
  inferTopicFromPrompt,
};
