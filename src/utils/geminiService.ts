// Gemini AI Service - Real AI-powered quiz generation and analysis
// Uses Google Gemini free-tier models with automatic fallback via official SDK

import { GoogleGenerativeAI } from '@google/generative-ai';

interface ModelConfig {
    name: string;
    thinkingLevel: 'minimal' | 'low';
    timeoutMs: number;
}

// Fastest model first; avoid "minimal" on gemini-4-hydrogen (use "low")
const GEMINI_MODEL_CHAIN: ModelConfig[] = [
    { name: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', timeoutMs: 12000 },
    { name: 'gemini-3.8-flash', thinkingLevel: 'low', timeoutMs: 15000 },
    { name: 'gemini-4-hydrogen', thinkingLevel: 'low', timeoutMs: 18000 },
];

interface UserProfile {
    age: number;
    educationLevel: string;
    location: string;
    interests: string[];
    careerGoals: string;
    preferredLearningStyle: string;
    timeCommitment: string;
    budgetRange: string;
    specificSubjects: string[];
}

interface QuizQuestion {
    id: number;
    question: string;
    category: string;
    relevantInterests: string[];
    options: {
        value: string;
        label: string;
        score: number;
    }[];
    adaptiveLevel: 'basic' | 'intermediate' | 'advanced';
    contextualWeight: number;
    difficulty?: 'easy' | 'moderate' | 'hard';
    hint?: string;
    questionType?: 'mcq' | 'scenario' | 'reasoning';
    correctAnswerIndex?: number;
}

interface PersonalizedInsight {
    category: string;
    strength: number;
    description: string;
    careerAlignment: number;
    nextSteps: string[];
}

interface AptitudeResults {
    categoryScores: Record<string, number>;
    personalizedInsights: PersonalizedInsight[];
    recommendedPaths: string[];
    confidenceScore: number;
    userProfile: UserProfile;
    detailedAnalysis?: string;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout>;
    const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
            reject(new Error(`Request timed out after ${timeoutMs}ms (${label})`));
        }, timeoutMs);
    });

    return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

class GeminiService {
    private genAI: GoogleGenerativeAI | null = null;
    private apiKey: string;
    private requestCache: Map<string, { data: any; timestamp: number }> = new Map();
    private cacheDuration = 5 * 60 * 1000; // 5 minutes

    constructor() {
        this.apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
        if (!this.apiKey || this.apiKey === 'your_api_key_here') {
            console.warn('⚠️ Gemini API key not configured. Please set VITE_GEMINI_API_KEY in .env.local');
        } else {
            this.genAI = new GoogleGenerativeAI(this.apiKey);
        }
    }

    private getCacheKey(type: string, data: any): string {
        return `${type}_${JSON.stringify(data)}`;
    }

    private getFromCache(key: string): any | null {
        const cached = this.requestCache.get(key);
        if (cached && Date.now() - cached.timestamp < this.cacheDuration) {
            console.log('✅ Using cached response');
            return cached.data;
        }
        return null;
    }

    private setCache(key: string, data: any): void {
        this.requestCache.set(key, { data, timestamp: Date.now() });
    }

    private isRetryableModelError(error: unknown): boolean {
        const status = (error as { status?: number })?.status;
        if (status === 503 || status === 429 || status === 404 || status === 408) {
            return true;
        }
        const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
        return (
            message.includes('503') ||
            message.includes('429') ||
            message.includes('404') ||
            message.includes('timed out') ||
            message.includes('timeout') ||
            message.includes('high demand') ||
            message.includes('overloaded') ||
            message.includes('rate limit') ||
            message.includes('quota') ||
            message.includes('resource_exhausted') ||
            message.includes('unavailable') ||
            message.includes('not found')
        );
    }

    private async callGemini(
        prompt: string,
        temperature: number = 0.7,
        maxOutputTokens: number = 2500
    ): Promise<string> {
        if (!this.genAI) {
            throw new Error('Gemini API key not configured. Please add your API key to .env.local file.');
        }

        let lastError: unknown;

        for (let i = 0; i < GEMINI_MODEL_CHAIN.length; i++) {
            const cfg = GEMINI_MODEL_CHAIN[i];
            try {
                const generationConfig: Record<string, any> = {
                    temperature,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens,
                    responseMimeType: 'application/json',
                    thinkingConfig: {
                        thinkingLevel: cfg.thinkingLevel,
                    },
                };

                const model = this.genAI.getGenerativeModel({
                    model: cfg.name,
                    generationConfig: generationConfig as any,
                });

                const result = await withTimeout(
                    model.generateContent(prompt),
                    cfg.timeoutMs,
                    cfg.name
                );
                const response = await result.response;
                return response.text();
            } catch (error) {
                lastError = error;
                const hasFallback = i < GEMINI_MODEL_CHAIN.length - 1;
                if (hasFallback && this.isRetryableModelError(error)) {
                    console.warn(
                        `⚠️ Gemini model "${cfg.name}" failed/slow, falling back to "${GEMINI_MODEL_CHAIN[i + 1].name}"`,
                        error
                    );
                    continue;
                }
                console.error('Gemini API call failed:', error);
                throw error;
            }
        }

        console.error('Gemini API call failed:', lastError);
        throw lastError;
    }

    async generateQuizQuestions(userProfile: UserProfile): Promise<QuizQuestion[]> {
        const cacheKey = this.getCacheKey('quiz', userProfile);
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const prompt = `You are an expert educational psychologist and career counselor. Generate a personalized aptitude assessment quiz.

USER PROFILE:
- Age: ${userProfile.age}
- Education Level: ${userProfile.educationLevel}
- Interests: ${userProfile.interests.join(', ')}
- Career Goals: ${userProfile.careerGoals}
- Learning Style: ${userProfile.preferredLearningStyle}
- Location: ${userProfile.location}

TASK: Generate exactly 10 diverse, thought-provoking MCQ questions to assess aptitudes, skills, and career alignment.

REQUIREMENTS:
1. Cover categories: logical-tech, creative-innovation, analytical-thinking, leadership-business, scientific-research, empathy-service, practical-skills
2. Mix MCQ, scenario-based, and reasoning questions (strictly 4 options each, 1 correct answer index)
3. Difficulty progression: 4 easy, 4 moderate, 2 hard
4. Tailored to interests (${userProfile.interests.join(', ')}) and age ${userProfile.age}
5. Include a short hint per question and relevantInterests array

OUTPUT FORMAT (strict JSON):
{
  "questions": [
    {
      "question": "Clear, engaging question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswerIndex": 0,
      "category": "logical-tech",
      "difficulty": "easy",
      "questionType": "mcq",
      "hint": "Helpful hint without giving away answer",
      "relevantInterests": ["interest1"]
    }
  ]
}

Return ONLY valid JSON.`;

        try {
            const response = await this.callGemini(prompt, 0.7, 3500);
            const parsed = JSON.parse(this.cleanResponse(response));

            const questions: QuizQuestion[] = parsed.questions.map((q: any, index: number) => ({
                id: index + 1,
                question: q.question,
                category: q.category || 'general',
                relevantInterests: q.relevantInterests || userProfile.interests,
                options: q.options.map((opt: string, i: number) => ({
                    value: `option_${i}`,
                    label: opt,
                    score: i === q.correctAnswerIndex ? 5 : Math.max(1, 3 - Math.abs((q.correctAnswerIndex || 0) - i))
                })),
                adaptiveLevel: q.difficulty === 'easy' ? 'basic' : q.difficulty === 'hard' ? 'advanced' : 'intermediate',
                contextualWeight: q.difficulty === 'hard' ? 1.5 : q.difficulty === 'moderate' ? 1.3 : 1.1,
                difficulty: q.difficulty,
                hint: q.hint,
                questionType: q.questionType,
                correctAnswerIndex: q.correctAnswerIndex
            }));

            this.setCache(cacheKey, questions);
            return questions;
        } catch (error) {
            console.error('Failed to generate quiz with AI:', error);
            throw new Error('Failed to generate quiz. Please check your API key and try again.');
        }
    }

    async analyzeQuizAnswers(
        userProfile: UserProfile,
        questions: QuizQuestion[],
        answers: Record<number, string>
    ): Promise<AptitudeResults> {
        const cacheKey = this.getCacheKey('analysis', { userProfile, answers });
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const quizData = questions.map(q => {
            const userAnswer = answers[q.id];
            const selectedOption = q.options.find(opt => opt.value === userAnswer);
            const correctOption = q.options[q.correctAnswerIndex || 0];
            const isCorrect = userAnswer === `option_${q.correctAnswerIndex}`;

            return {
                question: q.question,
                category: q.category,
                difficulty: q.difficulty,
                userAnswer: selectedOption?.label || 'Not answered',
                correctAnswer: correctOption?.label,
                isCorrect,
                questionType: q.questionType
            };
        });

        const prompt = `Analyze this aptitude test and provide concise, high-signal insights.

USER PROFILE:
- Age: ${userProfile.age}, Education: ${userProfile.educationLevel}
- Interests: ${userProfile.interests.join(', ')}
- Career Goals: ${userProfile.careerGoals}
- Learning Style: ${userProfile.preferredLearningStyle}

QUIZ RESULTS:
${JSON.stringify(quizData)}

OUTPUT FORMAT (strict JSON):
{
  "categoryScores": {
    "logical-tech": 85,
    "creative-innovation": 72,
    "analytical-thinking": 78,
    "leadership-business": 65,
    "scientific-research": 70,
    "empathy-service": 80,
    "practical-skills": 75
  },
  "personalizedInsights": [
    {
      "category": "Technology & Logic",
      "strength": 85,
      "description": "Concise analysis based on quiz performance",
      "careerAlignment": 90,
      "nextSteps": ["Action 1", "Action 2", "Action 3"]
    }
  ],
  "recommendedPaths": ["Career 1", "Career 2", "Career 3"],
  "confidenceScore": 82,
  "detailedAnalysis": "Concise paragraph covering strengths, areas to improve (<50 scores), and why recommendedPaths fit. Never leave recommendedPaths empty."
}

Return ONLY valid JSON.`;

        try {
            const response = await this.callGemini(prompt, 0.6, 2500);
            const parsed = JSON.parse(this.cleanResponse(response));

            const results: AptitudeResults = {
                categoryScores: parsed.categoryScores,
                personalizedInsights: parsed.personalizedInsights,
                recommendedPaths: parsed.recommendedPaths,
                confidenceScore: parsed.confidenceScore,
                userProfile,
                detailedAnalysis: parsed.detailedAnalysis
            };

            this.setCache(cacheKey, results);
            return results;
        } catch (error) {
            console.error('Failed to analyze quiz with AI:', error);
            throw new Error('Failed to analyze quiz results. Please try again.');
        }
    }

    async generateCollegeRecommendations(
        userProfile: UserProfile,
        quizResults: AptitudeResults,
        colleges: any[]
    ): Promise<Array<{ college: any; matchScore: number; rationale: string }>> {
        const cacheKey = this.getCacheKey('recommendations', {
            interests: userProfile.interests,
            paths: quizResults.recommendedPaths,
            collegeIds: colleges.map(c => c.id)
        });
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const topColleges = colleges.slice(0, 15);

        const prompt = `Rank these colleges for the student. Never return an empty recommendations array.

STUDENT:
- Age: ${userProfile.age}, Interests: ${userProfile.interests.join(', ')}
- Goals: ${userProfile.careerGoals}
- Paths: ${quizResults.recommendedPaths.join(', ')}
- Top Strengths: ${quizResults.personalizedInsights.slice(0, 3).map(i => i.category).join(', ')}

COLLEGES:
${topColleges.map((c, i) => `${i + 1}. [id:${c.id}] ${c.name} (${c.city}, ${c.state},${c.type}, rating ${c.rating}/5) - Courses:${c.courses.map((course: any) => course.name).slice(0, 3).join(', ')}`).join('\n')}

OUTPUT FORMAT (strict JSON):
{
  "recommendations": [
    {
      "collegeId": "exact-id-from-list",
      "matchScore": 90,
      "rationale": "2 concise sentences explaining program and goal fit."
    }
  ]
}

Return ONLY valid JSON.`;

        try {
            const response = await this.callGemini(prompt, 0.5, 2500);
            const parsed = JSON.parse(this.cleanResponse(response));

            const recommendations = parsed.recommendations
                .map((rec: any) => {
                    const college = topColleges.find(c => c.id === rec.collegeId);
                    return {
                        college,
                        matchScore: rec.matchScore,
                        rationale: rec.rationale
                    };
                })
                .filter((rec: any) => rec.college);

            this.setCache(cacheKey, recommendations);
            return recommendations;
        } catch (error) {
            console.error('Failed to generate college recommendations:', error);
            return [];
        }
    }

    async generateStreamsAndCourses(userProfile: UserProfile): Promise<any> {
        const cacheKey = this.getCacheKey('streams_courses', userProfile);
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const prompt = `Recommend 3-4 academic streams and courses for this student.

USER:
- Age: ${userProfile.age}, Education: ${userProfile.educationLevel}
- Interests: ${userProfile.interests.join(', ')}
- Goals: ${userProfile.careerGoals}, Style: ${userProfile.preferredLearningStyle}

OUTPUT FORMAT (strict JSON):
{
  "streams": [
    {
      "id": "stream_id",
      "name": "Stream Name",
      "description": "Why this stream fits",
      "icon": "🎓",
      "popularity": 85,
      "courses": [
        {
          "id": "course_id",
          "name": "Course Name",
          "description": "Brief description",
          "subjects": ["Sub1", "Sub2"],
          "careers": ["Career1", "Career2"],
          "duration": "3 years",
          "eligibility": "Eligibility"
        }
      ]
    }
  ]
}

Return ONLY valid JSON.`;

        try {
            const response = await this.callGemini(prompt, 0.6, 2500);
            const parsed = JSON.parse(this.cleanResponse(response));
            this.setCache(cacheKey, parsed.streams);
            return parsed.streams;
        } catch (error) {
            console.error('Failed to generate streams:', error);
            return [];
        }
    }

    async generateCareerPaths(userProfile: UserProfile): Promise<any> {
        const cacheKey = this.getCacheKey('career_paths', userProfile);
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const prompt = `Generate 5 concise, high-fit career roadmaps for this student.

USER:
- Interests: ${userProfile.interests.join(', ')}
- Goals: ${userProfile.careerGoals}
- Education: ${userProfile.educationLevel}

OUTPUT FORMAT (strict JSON):
{
  "careerPaths": [
    {
      "id": "unique-id",
      "title": "Job Title",
      "field": "Industry Field",
      "matchPercentage": 92,
      "salary": "₹X-Y LPA",
      "demand": "High",
      "growth": "+15% annually",
      "description": "Brief description",
      "education": {
        "degree": "Degree",
        "duration": "3-4 years",
        "skills": ["Skill1", "Skill2"]
      },
      "path": [
        { "stage": "Education", "items": ["Step 1"] },
        { "stage": "Skills", "items": ["Skill A"] },
        { "stage": "Experience", "items": ["Project/Internship"] },
        { "stage": "Career", "items": ["Entry Role"] }
      ],
      "exams": ["Exam 1"],
      "companies": ["Company 1"],
      "resources": [
        { "title": "Resource Name", "type": "Course", "url": "#" }
      ]
    }
  ]
}

Return ONLY valid JSON.`;

        try {
            const response = await this.callGemini(prompt, 0.6, 3000);
            const parsed = JSON.parse(this.cleanResponse(response));
            this.setCache(cacheKey, parsed.careerPaths);
            return parsed.careerPaths;
        } catch (error) {
            console.error('Failed to generate career paths:', error);
            return [];
        }
    }

    async generateCareerPathDetails(careerTitle: string, userProfile: UserProfile): Promise<any> {
        const cacheKey = this.getCacheKey('career_details', { careerTitle, userProfile });
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const prompt = `Create a concise career guide for "${careerTitle}" tailored to:
- Interests: ${userProfile.interests.join(', ')}
- Goals: ${userProfile.careerGoals}

OUTPUT FORMAT (strict JSON):
{
  "title": "${careerTitle}",
  "field": "Industry Name",
  "description": "2 sentences overview",
  "salaryRange": "₹X-Y LPA",
  "demandLevel": "High",
  "growthProjection": "15%",
  "workEnvironment": "Hybrid",
  "personalityFit": "Who fits this role",
  "matchPercentage": 90,
  "progression": [
    {
      "level": "Entry Level",
      "title": "Junior Title",
      "duration": "0-2 years",
      "salary": "₹X-Y LPA",
      "responsibilities": ["Task 1"],
      "skills": ["Skill 1"]
    },
    {
      "level": "Mid Level",
      "title": "Mid Title",
      "duration": "2-5 years",
      "salary": "₹X-Y LPA",
      "responsibilities": ["Task 1"],
      "skills": ["Skill 1"]
    }
  ],
  "education": {
    "degree": "Degree",
    "duration": "3-4 years",
    "subjects": ["Sub 1"],
    "topColleges": ["College 1"],
    "averageFees": "₹X LPA"
  },
  "skills": {
    "technical": ["Skill 1"],
    "soft": ["Skill 1"],
    "emerging": ["Skill 1"]
  },
  "dailyTasks": ["Task 1", "Task 2"],
  "challenges": ["Challenge 1"],
  "rewards": ["Reward 1"],
  "industryInsights": {
    "topCompanies": ["Company 1"],
    "locations": ["City 1"],
    "trends": ["Trend 1"]
  }
}

Return ONLY valid JSON.`;

        try {
            const response = await this.callGemini(prompt, 0.6, 2500);
            const parsed = JSON.parse(this.cleanResponse(response));
            this.setCache(cacheKey, parsed);
            return parsed;
        } catch (error) {
            console.error('Failed to generate career details:', error);
            return null;
        }
    }

    async getCollegeInsights(collegeName: string, userProfile: UserProfile): Promise<any> {
        const cacheKey = this.getCacheKey('college_insights', { collegeName, userProfile });
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const prompt = `Analyze fit of "${collegeName}" for interests: ${userProfile.interests.join(', ')}, goals: ${userProfile.careerGoals}.
Return ONLY JSON: { "insight": "2 sentences max", "matchLevel": "High" }`;

        try {
            const response = await this.callGemini(prompt, 0.5, 512);
            const parsed = JSON.parse(this.cleanResponse(response));
            this.setCache(cacheKey, parsed);
            return parsed;
        } catch (error) {
            return null;
        }
    }

    private cleanResponse(text: string): string {
        let clean = text.trim();
        if (clean.startsWith('```json')) {
            clean = clean.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        } else if (clean.startsWith('```')) {
            clean = clean.replace(/```\n?/g, '');
        }
        return clean.trim();
    }

    isConfigured(): boolean {
        return !!(this.apiKey && this.apiKey !== 'your_api_key_here');
    }
}

export const geminiService = new GeminiService();
export type { UserProfile, QuizQuestion, AptitudeResults, PersonalizedInsight };