
require('dotenv').config();

const OpenAI = require('openai');

async function testOpenAI() {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || 'gpt-4o';

  if (!apiKey) {
    console.log('ERROR: API key is missing.');
    return;
  }

  const client = new OpenAI({
    apiKey,
    timeout: 30000,
    maxRetries: 1,
  });

  try {
    console.log('Testing OpenAI connection...');
    console.log('Model:', model);

    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: 'user',
          content: 'Explain photosynthesis in two sentences.',
        },
      ],
      max_tokens: 150,
    });

    console.log('\nSUCCESS: OpenAI is working!');
    console.log(response.choices[0].message.content);
  } catch (error) {
    console.log('\nOPENAI ERROR');
    console.log('Message:', error.message);
    console.log('Status:', error.status);
    console.log('Code:', error.code);
    console.log('Type:', error.type);
  }
}

testOpenAI();
