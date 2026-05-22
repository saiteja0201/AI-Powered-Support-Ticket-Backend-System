"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeTicket = void 0;
const genai_1 = require("@google/genai");
const openai_1 = __importDefault(require("openai"));
const constants_1 = require("../config/constants");
const logger_1 = require("../utils/logger");
let geminiClient = null;
let openaiClient = null;
// Initialize clients at module level
if (constants_1.CONFIG.AI.GEMINI_API_KEY) {
    try {
        geminiClient = new genai_1.GoogleGenAI({ apiKey: constants_1.CONFIG.AI.GEMINI_API_KEY });
        logger_1.logger.info('Google Gen AI client initialized (functional)');
    }
    catch (err) {
        logger_1.logger.error('Failed to initialize Google Gen AI client:', err);
    }
}
if (constants_1.CONFIG.AI.OPENAI_API_KEY) {
    try {
        openaiClient = new openai_1.default({ apiKey: constants_1.CONFIG.AI.OPENAI_API_KEY });
        logger_1.logger.info('OpenAI client initialized (functional)');
    }
    catch (err) {
        logger_1.logger.error('Failed to initialize OpenAI client:', err);
    }
}
const isValidAnalysis = (data) => {
    return (data &&
        typeof data.summary === 'string' &&
        ['Technical', 'Billing', 'General', 'Account'].includes(data.category));
};
const fallbackAnalysis = (title, description) => {
    const combined = `${title} ${description}`.toLowerCase();
    let category = 'General';
    if (combined.includes('invoice') || combined.includes('billing') || combined.includes('payment') || combined.includes('refund') || combined.includes('charge')) {
        category = 'Billing';
    }
    else if (combined.includes('bug') || combined.includes('crash') || combined.includes('error') || combined.includes('api') || combined.includes('server') || combined.includes('slow')) {
        category = 'Technical';
    }
    else if (combined.includes('password') || combined.includes('login') || combined.includes('account') || combined.includes('sign up') || combined.includes('register')) {
        category = 'Account';
    }
    const shortDesc = description.length > 80 ? `${description.slice(0, 80)}...` : description;
    const summary = `Fallback Summary: Issue concerning '${title}'. Description preview: "${shortDesc}"`;
    return {
        category,
        summary,
    };
};
/**
 * Analyzes support ticket content to determine category and summary
 */
const analyzeTicket = async (title, description) => {
    const systemPrompt = `You are a professional support ticket categorization and summary system. 
Analyze the ticket title and description, and respond with a strictly formatted JSON object.
The category MUST be one of: "Technical", "Billing", "General", or "Account".
The summary MUST be a concise 1 to 2 sentences summarizing the user's primary concern.

Strict JSON format required:
{
  "category": "Technical" | "Billing" | "General" | "Account",
  "summary": "String detailing the core problem"
}`;
    const userPrompt = `Ticket Title: ${title}\nTicket Description: ${description}`;
    // 1. Try Google Gemini API
    if (geminiClient) {
        try {
            logger_1.logger.info('Analyzing ticket using Google Gemini...');
            const response = await geminiClient.models.generateContent({
                model: constants_1.CONFIG.AI.GEMINI_MODEL,
                contents: `${systemPrompt}\n\n${userPrompt}`,
                config: {
                    responseMimeType: 'application/json',
                },
            });
            const text = response.text;
            if (text) {
                const parsed = JSON.parse(text.trim());
                if (isValidAnalysis(parsed)) {
                    return parsed;
                }
            }
        }
        catch (error) {
            logger_1.logger.error('Gemini AI analysis failed, attempting fallback...', error);
        }
    }
    // 2. Try OpenAI API
    if (openaiClient) {
        try {
            logger_1.logger.info('Analyzing ticket using OpenAI...');
            const response = await openaiClient.chat.completions.create({
                model: constants_1.CONFIG.AI.OPENAI_MODEL,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                response_format: { type: 'json_object' },
            });
            const text = response.choices[0]?.message?.content;
            if (text) {
                const parsed = JSON.parse(text.trim());
                if (isValidAnalysis(parsed)) {
                    return parsed;
                }
            }
        }
        catch (error) {
            logger_1.logger.error('OpenAI analysis failed, attempting fallback...', error);
        }
    }
    // 3. Resilient Fallback Mock
    logger_1.logger.warn('No AI API keys configured or queries failed. Using rules-based fallback categorization.');
    return fallbackAnalysis(title, description);
};
exports.analyzeTicket = analyzeTicket;
//# sourceMappingURL=ai.service.js.map