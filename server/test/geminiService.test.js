const test = require('node:test');
const assert = require('node:assert/strict');
const { generateGeminiResponse } = require('../services/geminiService');

test('Gemini service fails fast when the server key is missing', async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    await assert.rejects(
      generateGeminiResponse({
        message: 'Test',
        history: [],
        systemInstruction: 'Use only test data.'
      }),
      /GEMINI_API_KEY is not configured/
    );
  } finally {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
});
