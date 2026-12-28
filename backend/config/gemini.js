const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

const getModel = (systemInstruction) =>
  genAI.getGenerativeModel(
    { model: MODEL_NAME, systemInstruction },
    { timeout: 30000 }
  );

const withRetry = async (fn, retries = 1) => {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (error) {
      const { status } = error;
      console.error('Gemini error:', status, error.message);
      const temporary = !status || status === 429 || status >= 500;
      if (temporary && i < retries) {
        await new Promise((r) => setTimeout(r, 2000));
        continue;
      }
      if (status === 429) throw new Error('AI limit reached. Please try again later.');
      if (temporary) throw new Error('AI is busy or slow. Please try again.');
      throw new Error('AI setup error. Check the server logs.');
    }
  }
};

const generateText = (prompt, systemInstruction) =>
  withRetry(async () => {
    const result = await getModel(systemInstruction).generateContent(prompt);
    return result.response.text();
  });

module.exports = { genAI, getModel, generateText, withRetry };
