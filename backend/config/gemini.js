const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

const BACKUP_MODEL = 'gemini-3.8-flash';

const getModel = (systemInstruction, model = MODEL_NAME) =>
  genAI.getGenerativeModel({ model, systemInstruction }, { timeout: 30000 });

const withRetry = async (fn) => {
  const models = [MODEL_NAME, BACKUP_MODEL];
  for (let i = 0; i < models.length; i++) {
    try {
      return await fn(models[i]);
    } catch (error) {
      console.error('Gemini error:', models[i], error.status, error.message);
      if (i < models.length - 1) continue;
      if (error.status === 429) throw new Error('AI limit reached. Please try again later.');
      throw new Error('AI is busy or slow. Please try again.');
    }
  }
};

const generateText = (prompt, systemInstruction) =>
  withRetry(async (name) => {
    const result = await getModel(systemInstruction, name).generateContent(prompt);
    return result.response.text();
  });

module.exports = { genAI, getModel, generateText, withRetry };
