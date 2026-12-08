const env = require('../config/env');
const cacheService = require('./cacheService');

// Normalize credentials once. A whitespace-only value must never count as a key.
const GEMINI_API_KEY = String(env.geminiApiKey || '').trim();
const GEMINI_MODEL = String(env.geminiModel || 'gemini-3.8-flash').trim();
const OPENAI_API_KEY = String(env.openAiApiKey || '').trim();
const OPENAI_BASE_URL = String(env.openAiBaseUrl || '').trim();

// --------------------------------------------------
// PROVIDER INITIALIZATION
// --------------------------------------------------

let openAiClient = null;

if (OPENAI_API_KEY || OPENAI_BASE_URL) {
  try {
    const OpenAI = require('openai');

    openAiClient = new OpenAI({
      apiKey: OPENAI_API_KEY || 'ollama',
      ...(OPENAI_BASE_URL ? { baseURL: OPENAI_BASE_URL } : {}),
      timeout: 25000,
      maxRetries: 1,
    });

    console.log('[AI Service] OpenAI-compatible client initialized.');
  } catch (err) {
    console.error(
      '[AI Service] OpenAI-compatible initialization failed:',
      err.message
    );
  }
}

// --------------------------------------------------
// TUTOR CONFIGURATION
// --------------------------------------------------

const CATEGORY_DIRECTIVES = {
  concept:
    'Explain core concepts clearly from first principles using analogies, key takeaways, and a quick check-for-understanding question.',
  problem_solver:
    'Guide the learner step by step through solving the problem, showing intermediate reasoning and highlighting common pitfalls.',
  quiz:
    'Generate targeted practice questions or interactive mini-quizzes with hints before revealing final answers.',
  exam_prep:
    'Structure a high-yield revision summary, key formulas and facts, memory hooks, and likely exam traps.',
  coding:
    'Act as a computer science and programming tutor. Explain algorithms clearly, provide runnable code examples, and analyze time and space complexity.',
  casual:
    'Maintain a warm, encouraging study-buddy tone while keeping explanations accurate and curiosity-driven.',
};

const LEARNING_STYLE_DIRECTIVES = {
  step_by_step: 'Break explanations into numbered sequential steps.',
  visual: 'Use structured ASCII diagrams, tables, and vivid mental imagery.',
  concise: 'Be crisp, high-signal, and bullet-driven without unnecessary filler.',
  socratic:
    'Ask guiding questions that nudge the student to discover the insight themselves.',
};

// --------------------------------------------------
// CURATED OFFLINE KNOWLEDGE
// --------------------------------------------------

const CURATED_TOPICS = [
  {
    pattern:
      /\bchola\b.*\b(first|founder|king|dynasty|ruler)\b|\b(first|founder)\b.*\bchola\b/i,
    title: 'First King of the Chola Dynasty',
    subject: 'History',
    answer: [
      '- **Imperial Chola Founder:** Vijayalaya Chola is widely recognized as the founder of the Imperial Chola dynasty.',
      '- He captured Thanjavur and established the foundation of the medieval Chola Empire.',
      '- Earlier Sangam-era Cholas existed before the Imperial revival.',
      '',
      '**Exam Tip:** For the founder of the Medieval or Imperial Chola dynasty, remember Vijayalaya Chola.',
    ].join('\n'),
  },
  {
    pattern: /\bnewton\b.*\b(law|laws|motion)\b/i,
    title: "Newton's Three Laws of Motion",
    subject: 'Physics',
    answer: [
      '1. **First Law (Inertia):** An object remains at rest or continues moving at constant velocity unless acted upon by a net external force.',
      '2. **Second Law:** Net force equals mass multiplied by acceleration: F = ma.',
      '3. **Third Law:** Every action force has an equal and opposite reaction force.',
    ].join('\n'),
  },
  {
    pattern: /\bbinary search\b/i,
    title: 'Binary Search Algorithm',
    subject: 'Computer Science',
    answer: [
      'Binary search finds a target in a **sorted array** by repeatedly dividing the search interval in half.',
      '',
      '```python',
      'def binary_search(nums, target):',
      '    left, right = 0, len(nums) - 1',
      '',
      '    while left <= right:',
      '        mid = left + (right - left) // 2',
      '',
      '        if nums[mid] == target:',
      '            return mid',
      '        elif nums[mid] < target:',
      '            left = mid + 1',
      '        else:',
      '            right = mid - 1',
      '',
      '    return -1',
      '```',
      '',
      '- **Time Complexity:** O(log n)',
      '- **Requirement:** The array must be sorted.',
    ].join('\n'),
  },
  {
    pattern: /\b(derivative|integral|calculus)\b/i,
    title: 'Calculus: Derivatives and Integrals',
    subject: 'Mathematics',
    answer: [
      '- **Derivative:** Measures the instantaneous rate of change of a function.',
      '- **Integral:** Measures accumulated change, such as the area under a curve.',
      '- **Fundamental Theorem of Calculus:** Differentiation and integration are closely related inverse operations.',
    ].join('\n'),
  },
  {
    pattern: /\b(photosynthesis|cellular respiration|atp)\b/i,
    title: 'Photosynthesis and Cellular Respiration',
    subject: 'Biology',
    answer: [
      '- **Photosynthesis:** Plants use light energy to convert carbon dioxide and water into glucose and oxygen.',
      '- **Cellular Respiration:** Cells break down glucose using oxygen to produce ATP, releasing carbon dioxide and water.',
      '- **ATP:** ATP is the main energy-carrying molecule used by cells.',
    ].join('\n'),
  },
];

// --------------------------------------------------
// SYSTEM PROMPT
// --------------------------------------------------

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
    `Target Level: ${difficultyLevel || 'intermediate'}. Calibrate vocabulary and depth accordingly.`,
    `Pedagogical Style: ${
      LEARNING_STYLE_DIRECTIVES[learningStyle] ||
      LEARNING_STYLE_DIRECTIVES.step_by_step
    }`,
    'Always answer the student’s actual question directly and completely before asking follow-up questions.',

'Never replace an answer with a quiz, hint, or question unless the student explicitly requests a quiz or asks to be tested.',

'For concept questions, explain the answer using clear examples and practical applications.',

'For questions containing multiple parts, answer every part.',

'After providing the complete answer, you may include one optional practice question to check understanding.',

'Avoid generic filler and unrelated examples.',

'Use clean Markdown with headings, bullet points, tables, or code blocks where helpful.',

'For quizzes, generate questions relevant to the selected subject and requested topic.',

'If the student asks for a specific number of questions, provide exactly that number.',

'Encourage active recall and verify understanding at the end.',
  ].join('\n');
}

// --------------------------------------------------
// TOPIC DETECTION
// --------------------------------------------------

function inferTopicFromPrompt(text) {
  const lower = String(text || '').toLowerCase();

  if (
    /(calculus|algebra|derivative|integral|equation|matrix|probability|math|\d+\s*[+\-*/]\s*\d+)/.test(
      lower
    )
  ) return 'Mathematics';

  if (
    /(code|javascript|python|react|algorithm|binary|recursion|sql|api)/.test(
      lower
    )
  ) return 'Computer Science';

  if (
    /(physics|newton|quantum|velocity|energy|circuit|thermodynamics)/.test(
      lower
    )
  ) return 'Physics';

  if (
    /(cell|dna|biology|photosynthesis|evolution|enzyme|atp|mitochondria)/.test(
      lower
    )
  ) return 'Biology';

  if (/(chemistry|molecule|acid|atom|reaction|periodic)/.test(lower)) {
    return 'Chemistry';
  }

  if (
    /(history|war|revolution|empire|dynasty|king|constitution|chola|maurya|gupta)/.test(
      lower
    )
  ) return 'History';

  if (
    /(economics|inflation|supply|demand|gdp|interest|monetary|fiscal)/.test(
      lower
    )
  ) return 'Economics';

  return 'General Studies';
}

// --------------------------------------------------
// PROVIDER DETECTION
// --------------------------------------------------

function detectOpenAiCompatibleMode() {
  const base = OPENAI_BASE_URL.toLowerCase();

  if (base.includes('groq.com')) return 'groq';
  if (base.includes('openrouter.ai')) return 'openrouter';

  if (
    base.includes('localhost') ||
    base.includes('127.0.0.1') ||
    base.includes('ollama')
  ) return 'ollama';

  return 'openai';
}

function getActiveProviderSummary() {
  if (GEMINI_API_KEY) return `gemini (${GEMINI_MODEL})`;

  if (openAiClient) {
    return `${detectOpenAiCompatibleMode()} (${env.openAiModel})`;
  }

  if (env.freeAiEnabled) return 'free_ai + builtin_tutor';

  return 'builtin_tutor';
}

// --------------------------------------------------
// SAFE ARITHMETIC SOLVER
// --------------------------------------------------

function trySolveArithmetic(prompt) {
  const cleaned = String(prompt || '')
    .replace(/^(what is|calculate|solve|evaluate)\s+/i, '')
    .replace(/\?+$/, '')
    .trim();

  if (
    !/^[0-9+\-*/().\s]+$/.test(cleaned) ||
    !/[+\-*/]/.test(cleaned)
  ) return null;

  const tokens = cleaned.match(/\d+(?:\.\d+)?|[+\-*/()]/g);

  if (!tokens || tokens.length === 0) return null;

  if (
    cleaned.replace(/\s+/g, '').replace(/\d+(?:\.\d+)?|[+\-*/()]/g, '') !== ''
  ) return null;

  let index = 0;

  function parseExpr() {
    let left = parseTerm();

    while (tokens[index] === '+' || tokens[index] === '-') {
      const op = tokens[index++];
      const right = parseTerm();

      left = op === '+' ? left + right : left - right;
    }

    return left;
  }

  function parseTerm() {
    let left = parseFactor();

    while (tokens[index] === '*' || tokens[index] === '/') {
      const op = tokens[index++];
      const right = parseFactor();

      if (op === '/' && right === 0) {
        throw new Error('Division by zero');
      }

      left = op === '*' ? left * right : left / right;
    }

    return left;
  }

  function parseFactor() {
    const token = tokens[index];

    if (token === '(') {
      index++;
      const value = parseExpr();

      if (tokens[index] !== ')') {
        throw new Error('Unmatched parenthesis');
      }

      index++;
      return value;
    }

    if (token === '-') {
      index++;
      return -parseFactor();
    }

    const number = Number(token);

    if (!Number.isFinite(number)) {
      throw new Error('Invalid number');
    }

    index++;
    return number;
  }

  try {
    const result = parseExpr();

    if (index !== tokens.length || !Number.isFinite(result)) {
      return null;
    }

    return {
      expression: cleaned,
      result: Number(result.toFixed(6)),
    };
  } catch {
    return null;
  }
}

// --------------------------------------------------
// GEMINI API
// --------------------------------------------------

async function generateWithGemini({
  prompt,
  history,
  systemPrompt,
  category,
}) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  if (typeof fetch !== 'function') {
    throw new Error('This Node.js version does not support fetch.');
  }

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${encodeURIComponent(GEMINI_MODEL)}:generateContent`;

  const contents = [];

  for (const msg of history.slice(-10)) {
    const text = String(msg.content || '').trim();

    if (!text) continue;

    contents.push({
      role:
        msg.sender === 'ai' || msg.sender === 'assistant'
          ? 'model'
          : 'user',
      parts: [{ text }],
    });
  }

  contents.push({
    role: 'user',
    parts: [{ text: String(prompt || '') }],
  });

  const requestBody = JSON.stringify({
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    contents,
    generationConfig: {
      temperature:
        category === 'quiz' || category === 'casual' ? 0.7 : 0.4,
      maxOutputTokens: 1200,
    },
  });

  let response;
  let data = {};

  // Retry temporary server errors and network failures up to three attempts.
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 30000);

    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': GEMINI_API_KEY,
        },
        signal: controller.signal,
        body: requestBody,
      });

      data = await response.json().catch(() => ({}));

      if (response.ok) break;

      const temporaryError = [500, 502, 503, 504].includes(
        response.status
      );

      if (!temporaryError || attempt === 2) {
        const error = new Error(
          data?.error?.message || `Gemini HTTP ${response.status}`
        );

        error.status = response.status;
        throw error;
      }

      const delay = 1500 * (2 ** attempt);

      console.warn(
        `[AI Service] Gemini returned ${response.status}. ` +
        `Retrying in ${delay}ms (attempt ${attempt + 2}/3).`
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
    } catch (err) {
      if (err.status) throw err;

      if (attempt === 2) throw err;

      const delay = 1500 * (2 ** attempt);

      console.warn(
        `[AI Service] Gemini connection failed. ` +
        `Retrying in ${delay}ms: ${err.message}`
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
    } finally {
      clearTimeout(timeout);
    }
  }

  if (!response || !response.ok) {
    throw new Error('Gemini could not generate a response.');
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];

  const content = parts
    .map((part) => part.text || '')
    .join('')
    .trim();

  if (!content) {
    throw new Error('Gemini returned an empty response.');
  }

  return {
    content,
    model: GEMINI_MODEL,
    tokensUsed: data?.usageMetadata?.totalTokenCount || 0,
    mode: 'gemini',
  };
}

// --------------------------------------------------
// OPENAI / GROQ / OPENROUTER / OLLAMA
// --------------------------------------------------

async function generateWithOpenAICompatible({
  prompt,
  history,
  systemPrompt,
  category,
}) {
  if (!openAiClient) {
    throw new Error('OpenAI-compatible provider is not configured.');
  }

  const messages = [
    {
      role: 'system',
      content: systemPrompt,
    },
    ...history.slice(-10).map((msg) => ({
      role:
        msg.sender === 'ai' || msg.sender === 'assistant'
          ? 'assistant'
          : 'user',
      content: String(msg.content || ''),
    })),
    {
      role: 'user',
      content: String(prompt || ''),
    },
  ];

  const completion = await openAiClient.chat.completions.create({
    model: env.openAiModel,
    messages,
    temperature:
      category === 'quiz' || category === 'casual' ? 0.7 : 0.4,
    max_tokens: 1200,
  });

  const content = completion.choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new Error(
      'OpenAI-compatible provider returned an empty response.'
    );
  }

  return {
    content,
    model: completion.model || env.openAiModel,
    tokensUsed: completion.usage?.total_tokens || 0,
    mode: detectOpenAiCompatibleMode(),
  };
}

// --------------------------------------------------
// FREE WEB AI FALLBACK
// --------------------------------------------------

async function generateWithFreeWebAI({
  prompt,
  history,
  systemPrompt,
}) {
  if (typeof fetch !== 'function' || !env.freeAiEnabled) {
    return null;
  }

  const messages = [
    {
      role: 'system',
      content: systemPrompt,
    },
    ...history.slice(-6).map((msg) => ({
      role:
        msg.sender === 'ai' || msg.sender === 'assistant'
          ? 'assistant'
          : 'user',
      content: String(msg.content || ''),
    })),
    {
      role: 'user',
      content: String(prompt || ''),
    },
  ];

  try {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 15000);

    let response;

    try {
      response = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'openai',
          messages,
        }),
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      console.warn(
        `[AI Service] Free web AI returned HTTP ${response.status}.`
      );

      return null;
    }

    const data = await response.json().catch(() => null);

    const content =
      data?.choices?.[0]?.message?.content?.trim();

    if (
      !content ||
      content.length < 15 ||
      /<!doctype html|<html/i.test(content)
    ) {
      return null;
    }

    return {
      content,
      model: 'pollinations-free',
      tokensUsed: data?.usage?.total_tokens || 0,
      mode: 'free_ai',
    };
  } catch (err) {
    console.warn(
      '[AI Service] Free web AI unavailable:',
      err.name === 'AbortError' ? 'Request timed out.' : err.message
    );

    return null;
  }
}

// --------------------------------------------------
// WIKIPEDIA KNOWLEDGE LOOKUP
// --------------------------------------------------

async function fetchWikipediaTutorContext(query, subject = 'General') {
  if (typeof fetch !== 'function') return null;

  const baseQuery = String(query || '')
    .replace(
      /^(who|what|when|where|why|how)\s+(is|was|are|were|did|does|do)\s+(a|an|the\s+)?/i,
      ''
    )
    .replace(/\?+$/, '')
    .trim();

  if (baseQuery.length < 3) return null;

  const searchQuery =
    subject &&
    subject !== 'General' &&
    !baseQuery.toLowerCase().includes(subject.toLowerCase())
      ? `${baseQuery} ${subject}`
      : baseQuery;

  try {
    const searchUrl =
      'https://en.wikipedia.org/w/api.php?action=query' +
      '&list=search' +
      `&srsearch=${encodeURIComponent(searchQuery)}` +
      '&srlimit=3&format=json&origin=*';

    const searchRes = await fetch(searchUrl, {
      signal: AbortSignal.timeout(4000),
    });

    if (!searchRes.ok) return null;

    const searchData = await searchRes.json();

    const candidates = searchData?.query?.search || [];

    if (candidates.length === 0) return null;

    for (const candidate of candidates) {
      const extractUrl =
        'https://en.wikipedia.org/w/api.php?action=query' +
        '&prop=extracts&exintro=1&explaintext=1&exsentences=5' +
        `&titles=${encodeURIComponent(candidate.title)}` +
        '&format=json&origin=*';

      const extractRes = await fetch(extractUrl, {
        signal: AbortSignal.timeout(4000),
      });

      if (!extractRes.ok) continue;

      const extractData = await extractRes.json();

      const pages = extractData?.query?.pages || {};

      const firstPage = Object.values(pages)[0];

      const extract = firstPage?.extract?.trim();

      if (
        !extract ||
        /\bmay refer to:\s*$/i.test(extract) ||
        extract.length < 40
      ) {
        continue;
      }

      return {
        title: firstPage.title || candidate.title,
        extract,
      };
    }

    return null;
  } catch {
    return null;
  }
}

// --------------------------------------------------
// BUILT-IN TUTOR FOOTER
// --------------------------------------------------

function formatTutorFooter(category, difficultyLevel, learningStyle) {
  if (category === 'quiz') {
    return (
      '> **Practice Prompt:** Try answering one takeaway from memory. Reply with your summary and I will check it!'
    );
  }

  if (learningStyle === 'socratic') {
    return (
      `> **Socratic Check (${difficultyLevel}):** ` +
      'Based on this, why do you think this detail matters?'
    );
  }

  return (
    '> **Quick Check:** Would you like a practice quiz, deeper explanation, or step-by-step notes on this topic?'
  );
}

// --------------------------------------------------
// BUILT-IN TUTOR
// --------------------------------------------------

async function generateBuiltInTutorResponse({
  prompt,
   history = [],
  category,
  subject,
  difficultyLevel,
  learningStyle,
  chatbotName,
  skipExternalLookup = false,
}) {
  const cleanPrompt = String(prompt || '').trim();
  const previousAssistant = [...history].reverse().find(
  (msg) => msg.sender === 'ai' || msg.sender === 'assistant'
);

const previousUser = [...history].reverse().find(
  (msg) => msg.sender === 'user'
);

const isYesReply = /^(yes|yes please|sure|okay|ok|yeah|yep|please do)$/i.test(
  cleanPrompt
);

if (
  isYesReply &&
  previousAssistant &&
  /practice quiz|deeper explanation|step-by-step notes/i.test(previousAssistant.content)
) {
  const topic = previousUser?.content || subject || 'the previous topic';

  return [
    `### Quick Practice Quiz: ${topic}`,
    'Let’s check your understanding!',
    '',
    '**1.** What is the main requirement for binary search?',
    'A. The array must be sorted',
    'B. The array must contain only positive numbers',
    'C. The array must have an even number of elements',
    '',
    '**2.** What does `mid` represent in binary search?',
    'A. The first element',
    'B. The middle index of the current search range',
    'C. The last element',
    '',
    '**3.** If the target is greater than `nums[mid]`, what should happen?',
    'A. Move `right` to `mid - 1`',
    'B. Move `left` to `mid + 1`',
    'C. Stop the search',
    '',
    'Reply with your answers, for example: 1-A, 2-B, 3-B.',
  ].join('\\n');
}
  const tutor = chatbotName || 'EduMentor AI';

  const topic =
    subject && subject !== 'General'
      ? subject
      : inferTopicFromPrompt(cleanPrompt);

  const mathSolution = trySolveArithmetic(cleanPrompt);

  if (mathSolution) {
    return [
      `### ${tutor} — Step-by-Step Math Solution`,
      `1. **Expression:** \`${mathSolution.expression}\``,
      '2. **Order of Operations:** Evaluate parentheses first, then multiplication and division, then addition and subtraction.',
      `3. **Result:** **${mathSolution.result}**`,
      '',
      formatTutorFooter(category, difficultyLevel, learningStyle),
    ].join('\n');
  }

  const curated = CURATED_TOPICS.find((item) =>
    item.pattern.test(cleanPrompt)
  );

  if (curated) {
    return [
      `### ${tutor} — ${curated.title} (${curated.subject} · ${difficultyLevel})`,
      curated.answer,
      '',
      formatTutorFooter(category, difficultyLevel, learningStyle),
    ].join('\n');
  }

  if (!skipExternalLookup) {
    const wiki = await fetchWikipediaTutorContext(cleanPrompt, subject);

    if (wiki) {
      return [
        `### ${tutor} — ${wiki.title} (${topic} · ${difficultyLevel})`,
        wiki.extract,
        '',
        formatTutorFooter(category, difficultyLevel, learningStyle),
        '',
        '_Answered via Built-in Tutor Knowledge Lookup. Configure Gemini or another AI provider for full conversational tutoring._',
      ].join('\n');
    }
  }

  return [
    `### ${tutor} — ${topic} Study Guide (${difficultyLevel})`,
    `I received your question: **"${cleanPrompt}"**.`,
    '',
    'Right now, Built-in Tutor Mode could not reach an external AI provider.',
    '- Check your Gemini API key and model configuration.',
    '- Check your internet connection.',
    '- Check the backend terminal for the provider error.',
    '- Try again when the AI provider is available.',
  ].join('\n');
}

// --------------------------------------------------
// MAIN TUTOR RESPONSE
// --------------------------------------------------

async function generateTutorReply({
  prompt,
  history = [],
  userPreferences = {},
  category = 'concept',
  subject = 'General',
  skipExternalLookup = false,
}) {
  const startedAt = Date.now();

  prompt = String(prompt || '').trim();

  history = Array.isArray(history) ? history : [];

  userPreferences =
    userPreferences && typeof userPreferences === 'object'
      ? userPreferences
      : {};

  const difficultyLevel =
    userPreferences.difficultyLevel || 'intermediate';

  const learningStyle =
    userPreferences.learningStyle || 'step_by_step';

  const chatbotName =
    userPreferences.chatbotName || 'EduMentor AI';

  const configuredProvider = GEMINI_API_KEY
    ? 'gemini'
    : openAiClient
      ? detectOpenAiCompatibleMode()
      : env.freeAiEnabled && !skipExternalLookup
        ? 'free_ai'
        : 'builtin_tutor';

  const configuredModel = GEMINI_API_KEY
    ? GEMINI_MODEL
    : openAiClient
      ? env.openAiModel
      : configuredProvider === 'free_ai'
        ? 'pollinations-free'
        : 'builtin-tutor-v2';

  const isCacheable =
    history.length === 0 &&
    (category === 'concept' || category === 'exam_prep');

  const cacheKey = cacheService.buildKey({
    prompt,
    category,
    subject,
    difficultyLevel,
    learningStyle,
    chatbotName,
    provider: configuredProvider,
    model: configuredModel,
  });

  if (isCacheable) {
    const cached = cacheService.get(cacheKey);

    if (cached) {
      return {
        ...cached,
        cached: true,
        responseTimeMs: Math.max(1, Date.now() - startedAt),
      };
    }
  }

  const systemPrompt = buildTutorSystemPrompt({
    chatbotName,
    category,
    subject,
    difficultyLevel,
    learningStyle,
  });

  let result = null;

  // 1. GEMINI
  if (GEMINI_API_KEY && !skipExternalLookup) {
    try {
      result = await generateWithGemini({
        prompt,
        history,
        systemPrompt,
        category,
      });

      console.log('[AI Service] Gemini response generated.');
    } catch (err) {
      console.error('[AI Service] Gemini request failed:', {
        message: err.message,
        status: err.status,
      });
    }
  }

  // 2. OPENAI-COMPATIBLE PROVIDER
  if (!result && openAiClient && !skipExternalLookup) {
    try {
      result = await generateWithOpenAICompatible({
        prompt,
        history,
        systemPrompt,
        category,
      });

      console.log(
        '[AI Service] OpenAI-compatible response generated.'
      );
    } catch (err) {
      console.error(
        '[AI Service] OpenAI-compatible request failed:',
        {
          message: err.message,
          status: err.status,
          code: err.code,
        }
      );
    }
  }

  // 3. FREE WEB AI
  if (!result && env.freeAiEnabled && !skipExternalLookup) {
    result = await generateWithFreeWebAI({
      prompt,
      history,
      systemPrompt,
    });

    if (result) {
      console.log('[AI Service] Free web AI response generated.');
    }
  }

  // 4. BUILT-IN TUTOR
  if (!result) {
    const content = await generateBuiltInTutorResponse({
      prompt,
      history,
      category,
      subject,
      difficultyLevel,
      learningStyle,
      chatbotName,
      skipExternalLookup,
    });

    result = {
      content,
      model: 'builtin-tutor-v2',
      tokensUsed: 0,
      mode: 'builtin_tutor',
    };
  }

  result.cached = false;

  result.responseTimeMs = Math.max(
    1,
    Date.now() - startedAt
  );

  // Do not cache built-in fallback responses.
  if (
    isCacheable &&
    result.content &&
    result.mode !== 'builtin_tutor'
  ) {
    cacheService.set(cacheKey, {
      content: result.content,
      model: result.model,
      tokensUsed: result.tokensUsed,
      mode: result.mode,
    });
  }

  return result;
}

// --------------------------------------------------
// EXPORTS
// --------------------------------------------------

module.exports = {
  generateTutorReply,
  buildTutorSystemPrompt,
  inferTopicFromPrompt,
  trySolveArithmetic,
  getActiveProviderSummary,
};
