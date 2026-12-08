
require('dotenv').config();

async function testGemini() {
  try {
    const { GoogleGenAI } = await import('@google/genai');

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
      contents: 'Explain cellular respiration in simple terms for a student.',
    });

    console.log('\nSUCCESS: Gemini API is working!\n');
    console.log(response.text);

  } catch (error) {
    console.error('\nGEMINI API TEST FAILED');
    console.error('Message:', error.message);
    console.error('Status:', error.status);
    console.error('Code:', error.code);
  }
}

testGemini();
