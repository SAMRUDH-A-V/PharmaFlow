const { GoogleGenAI } = require('@google/genai');

const DEFAULT_MODEL = 'gemini-4-hydrogen';

function toInteractionStep(entry) {
  return {
    type: entry.role === 'assistant' ? 'model_output' : 'user_input',
    content: [{ type: 'text', text: entry.content }]
  };
}

async function generateGeminiResponse({ message, history, systemInstruction }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const input = history.map(toInteractionStep);
  input.push(toInteractionStep({ role: 'user', content: message }));

  const result = await ai.interactions.create({
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    system_instruction: systemInstruction,
    input,
    generation_config: { temperature: 0.2 },
    store: false
  }, { timeout_ms: 20000 });
  const answer = result.output_text;
  if (typeof answer !== 'string' || !answer.trim()) {
    throw new Error('Gemini returned no text response.');
  }
  return answer.trim();
}

module.exports = { DEFAULT_MODEL, generateGeminiResponse };
