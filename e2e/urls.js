// Where the test copy of StudyDen runs. Different ports from development.
export const BASE_URL = process.env.BASE_URL || 'http://localhost:5174';
export const API_URL = process.env.API_URL || 'http://localhost:9121';

// The fake AI that replaces Gemini during tests.
export const LLM_URL = process.env.LLM_URL || 'http://localhost:9131';
