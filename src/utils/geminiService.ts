// Gemini AI Service - Real AI-powered quiz generation and analysis
// Uses Google Gemini 2.5 Flash with official SDK

import { GoogleGenerativeAI } from '@google/generative-ai';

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

    private async callGemini(prompt: string, temperature: number = 0.7): Promise<string> {
        if (!this.genAI) {
            throw new Error('Gemini API key not configured. Please add your API key to .env.local file.');
        }

        try {
            const model = this.genAI.getGenerativeModel({
                model: 'gemini-2.5-flash',
                generationConfig: {
                    temperature,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 8192,
                    responseMimeType: 'application/json'
                }
            });

            const result = await model.generateContent(prompt);
            const response = await result.response;
            return response.text();
        } catch (error) {
            console.error('Gemini API call failed:', error);
            throw error;
        }
    }

    /**
     * Generate personalized quiz questions using AI
     */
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

TASK: Generate exactly 10 diverse, thought-provoking questions to assess this person's aptitudes, skills, and career alignment.

REQUIREMENTS:
1. Questions should cover multiple categories: logical-tech, creative-innovation, analytical-thinking, leadership-business, scientific-research, empathy-service, practical-skills
2. Mix question types: MCQ (factual), scenario-based (situational judgment), reasoning (analytical)
3. Difficulty progression: 4 easy, 4 moderate, 2 hard questions
4. Each question must relate to their interests: ${userProfile.interests.join(', ')}
5. Age-appropriate language for ${userProfile.age} year old
6. Include helpful hints for each question
7. Provide 4 answer options for each question, with one correct answer
8.No generic or vague questions; be specific and personalized
9.Do Not include any questions that are irrelevant to their profile or interests
10.Do not genrate any questions that are too easy or too hard for their age and education level
11. Ensure questions are engaging, practical, and reflective of real-world scenarios
12.Do Not genarte questions other than MCQ'S model type questions ,like descriptive, fill-in-the-blank, or essay questions.Strictly use MCQ'S model type questions only.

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
      "relevantInterests": ["interest1", "interest2"]
    }
  ]
}

Generate the quiz now. Return ONLY valid JSON, no markdown formatting.`;

        try {
            const response = await this.callGemini(prompt, 0.8);

            // Clean response - remove markdown code blocks if present
            let cleanResponse = response.trim();
            if (cleanResponse.startsWith('```json')) {
                cleanResponse = cleanResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '');
            } else if (cleanResponse.startsWith('```')) {
                cleanResponse = cleanResponse.replace(/```\n?/g, '');
            }

            const parsed = JSON.parse(cleanResponse);

            // Convert AI response to internal format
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

    /**
     * Analyze quiz answers using AI
     */
    async analyzeQuizAnswers(
        userProfile: UserProfile,
        questions: QuizQuestion[],
        answers: Record<number, string>
    ): Promise<AptitudeResults> {
        const cacheKey = this.getCacheKey('analysis', { userProfile, answers });
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        // Prepare quiz data for AI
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

        const prompt = `You are an expert career counselor and psychologist. Analyze this aptitude test and provide detailed insights.

USER PROFILE:
- Age: ${userProfile.age}
- Education: ${userProfile.educationLevel}
- Interests: ${userProfile.interests.join(', ')}
- Career Goals: ${userProfile.careerGoals}
- Learning Style: ${userProfile.preferredLearningStyle}

QUIZ RESULTS:
${JSON.stringify(quizData, null, 2)}

TASK: Provide a comprehensive analysis of this person's aptitudes, strengths, and career alignment.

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
      "description": "Detailed analysis of strength in this area based on quiz performance",
      "careerAlignment": 90,
      "nextSteps": ["Specific action 1", "Specific action 2", "Specific action 3"]
    }
  ],
  "recommendedPaths": [
    "Computer Science",
    "Data Science",
    "Software Engineering"
  ],
  "confidenceScore": 82,
  "detailedAnalysis": "Comprehensive paragraph explaining overall aptitude profile, key strengths, areas for development, and why the recommended paths are suitable."
}

REQUIREMENTS:
1. Provide scores (0-100) for all relevant categories based on quiz performance
2. Generate 3-5 personalized insights with actionable next steps
3. Recommend 3-5 career paths that align with their profile and quiz results
4. Calculate confidence score (0-100) based on answer consistency and profile completeness
5. Write detailed analysis in encouraging, professional tone
6. Be specific and personalized - reference their interests and goals
7.if any category has a low score (<50), provide constructive advice for improvement
8.if the user is irrelevant to any category, provide alternative career suggestions ,but do not leave the recommendedPaths empty(**very very high priority**).

Return ONLY valid JSON, no markdown formatting.`;

        try {
            const response = await this.callGemini(prompt, 0.7);

            // Clean response
            let cleanResponse = response.trim();
            if (cleanResponse.startsWith('```json')) {
                cleanResponse = cleanResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '');
            } else if (cleanResponse.startsWith('```')) {
                cleanResponse = cleanResponse.replace(/```\n?/g, '');
            }

            const parsed = JSON.parse(cleanResponse);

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

    /**
     * Generate AI-powered college recommendations
     */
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

        // Limit to top 20 colleges by distance to avoid token limits
        const topColleges = colleges.slice(0, 20);

        const prompt = `You are an expert education counselor. Match this student with the best colleges from the provided list.

STUDENT PROFILE:
- Age: ${userProfile.age}
- Interests: ${userProfile.interests.join(', ')}
- Career Goals: ${userProfile.careerGoals}
- Recommended Career Paths: ${quizResults.recommendedPaths.join(', ')}
- Top Strengths: ${quizResults.personalizedInsights.slice(0, 3).map(i => i.category).join(', ')}

AVAILABLE COLLEGES:
${topColleges.map((c, i) => `${i + 1}. ${c.name} - ${c.city}, ${c.state}
   Type: ${c.type}
   Rating: ${c.rating}/5
   Courses: ${c.courses.map((course: any) => course.name).slice(0, 3).join(', ')}
`).join('\n')}

TASK: Rank these colleges by fit for this student and provide match explanations.

OUTPUT FORMAT (strict JSON):
{
  "recommendations": [
    {
      "collegeId": "college-id-from-list",
      "matchScore": 95,
      "rationale": "Specific explanation of why this college is a great fit, mentioning relevant programs, alignment with career goals, and student's strengths"
    }
  ]
}

REQUIREMENTS:
1. Rank ALL colleges from the list
2. Match scores: 0-100 (consider program alignment, student interests, career goals)
3. Rationale must be specific and personalized (2-3 sentences)
4. Prioritize colleges with programs matching recommended career paths
5.You should not leave reccomendations empty, even if the student is not a perfect fit for any college. Reccomend the best college possible from the list, even if the match score is low.(**very very high priority**).
6.return only the JSON object with the recommendations array. Do not include any additional text, explanations, or markdown formatting.

Return ONLY valid JSON, no markdown formatting.`;

        try {
            const response = await this.callGemini(prompt, 0.6);

            let cleanResponse = response.trim();
            if (cleanResponse.startsWith('```json')) {
                cleanResponse = cleanResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '');
            } else if (cleanResponse.startsWith('```')) {
                cleanResponse = cleanResponse.replace(/```\n?/g, '');
            }

            const parsed = JSON.parse(cleanResponse);

            // Map AI recommendations back to college objects
            const recommendations = parsed.recommendations.map((rec: any) => {
                const college = topColleges.find(c => c.id === rec.collegeId);
                return {
                    college,
                    matchScore: rec.matchScore,
                    rationale: rec.rationale
                };
            }).filter((rec: any) => rec.college); // Remove any not found

            this.setCache(cacheKey, recommendations);
            return recommendations;
        } catch (error) {
            console.error('Failed to generate college recommendations:', error);
            // Return empty array on error - caller can handle fallback
            return [];
        }
    }

    /**
     * Generate personalized streams and courses based on user profile
     */
    async generateStreamsAndCourses(userProfile: UserProfile): Promise<any> {
        const cacheKey = this.getCacheKey('streams_courses', userProfile);
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const prompt = `You are an expert academic counselor. Suggest academic streams and courses for a student.

USER PROFILE:
- Age: ${userProfile.age}
- Education: ${userProfile.educationLevel}
- Interests: ${userProfile.interests.join(', ')}
- Career Goals: ${userProfile.careerGoals}
- Learning Style: ${userProfile.preferredLearningStyle}

TASK: Recommend 3-4 academic streams (e.g., Science, Commerce, Arts, Vocational) and specific courses within them that align with this profile.

OUTPUT FORMAT (strict JSON):
{
  "streams": [
    {
      "id": "stream_id",
      "name": "Stream Name",
      "description": "Why this stream fits the user",
      "icon": "Emoji",
      "popularity": 85,
      "courses": [
        {
          "id": "course_id",
          "name": "Course Name",
          "description": "Brief course description",
          "subjects": ["Sub1", "Sub2", "Sub3"],
          "careers": ["Career1", "Career2"],
          "duration": "3 years",
          "eligibility": "Eligibility criteria"
        }
      ]
    }
  ]
}

Return ONLY valid JSON.`;

        try {
            const response = await this.callGemini(prompt, 0.7);
            const parsed = JSON.parse(this.cleanResponse(response));
            this.setCache(cacheKey, parsed.streams);
            return parsed.streams;
        } catch (error) {
            console.error('Failed to generate streams:', error);
            return [];
        }
    }

    /**
     * Generate detailed career paths based on user profile
     */
    async generateCareerPaths(userProfile: UserProfile): Promise<any> {
        const cacheKey = this.getCacheKey('career_paths', userProfile);
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const prompt = `You are a career coach. Create detailed career roadmaps for a student.

USER PROFILE:
- Interests: ${userProfile.interests.join(', ')}
- Career Goals: ${userProfile.careerGoals}
- Education: ${userProfile.educationLevel}

TASK: Generate 6 detailed career paths that strongly match this profile.

OUTPUT FORMAT (strict JSON):
{
  "careerPaths": [
    {
      "id": "unique-id",
      "title": "Job Title",
      "field": "Industry Field",
      "matchPercentage": 95,
      "salary": "₹X-Y LPA",
      "demand": "High/Very High/Medium",
      "growth": "Growth trend (e.g., +15% annually)",
      "description": "Brief description",
      "education": {
        "degree": "Required Degree",
        "duration": "Years",
        "skills": ["Skill1", "Skill2", "Skill3"]
      },
      "path": [
        { "stage": "Education", "items": ["Step 1", "Step 2"] },
        { "stage": "Skills", "items": ["Skill A", "Skill B"] },
        { "stage": "Experience", "items": ["Internship type", "Project type"] },
        { "stage": "Career", "items": ["Junior Role", "Senior Role"] }
      ],
      "exams": ["Exam 1", "Exam 2"],
      "companies": ["Company 1", "Company 2"],
      "resources": [
        { "title": "Resource Name", "type": "Course/Book", "url": "#" }
      ]
    }
  ]
}

Return ONLY valid JSON.`;

        try {
            const response = await this.callGemini(prompt, 0.7);
            const parsed = JSON.parse(this.cleanResponse(response));
            this.setCache(cacheKey, parsed.careerPaths);
            return parsed.careerPaths;
        } catch (error) {
            console.error('Failed to generate career paths:', error);
            return [];
        }
    }

    /**
     * Generate comprehensive details for a specific career path
     */
    async generateCareerPathDetails(careerTitle: string, userProfile: UserProfile): Promise<any> {
        const cacheKey = this.getCacheKey('career_details', { careerTitle, userProfile });
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const prompt = `You are an expert career counselor. Create a comprehensive career guide for "${careerTitle}" tailored to this student.
        
USER PROFILE:
- Interests: ${userProfile.interests.join(', ')}
- Career Goals: ${userProfile.careerGoals}

OUTPUT FORMAT (strict JSON matching this structure):
{
  "title": "${careerTitle}",
  "field": "Industry Name",
  "description": "2-3 sentences overview",
  "salaryRange": "₹X-Y LPA",
  "demandLevel": "High/Very High",
  "growthProjection": "XX%",
  "workEnvironment": "Office/Remote/Hybrid",
  "personalityFit": "Who fits this role?",
  "matchPercentage": 90,
  "progression": [
    {
      "level": "Entry Level",
      "title": "Job Title",
      "duration": "0-2 years",
      "salary": "₹X-Y LPA",
      "responsibilities": ["Task 1", "Task 2"],
      "skills": ["Skill 1", "Skill 2"]
    },
    {
      "level": "Mid Level",
      "title": "Senior Title",
      "duration": "2-5 years",
      "salary": "₹X-Y LPA",
      "responsibilities": ["Task 1", "Task 2"],
      "skills": ["Skill 1", "Skill 2"]
    }
  ],
  "education": {
    "degree": "Required Degree",
    "duration": "Years",
    "subjects": ["Sub 1", "Sub 2"],
    "topColleges": ["College 1", "College 2"],
    "averageFees": "₹X LPA"
  },
  "skills": {
    "technical": ["Tech Skill 1", "Tech Skill 2"],
    "soft": ["Soft Skill 1", "Soft Skill 2"],
    "emerging": ["Future Skill 1"]
  },
  "dailyTasks": ["Task 1", "Task 2", "Task 3"],
  "challenges": ["Challenge 1", "Challenge 2"],
  "rewards": ["Reward 1", "Reward 2"],
  "industryInsights": {
    "topCompanies": ["Comp 1", "Comp 2"],
    "locations": ["City 1", "City 2"],
    "trends": ["Trend 1", "Trend 2"]
  }
}
Return ONLY valid JSON.`;

        try {
            const response = await this.callGemini(prompt, 0.7);
            const parsed = JSON.parse(this.cleanResponse(response));
            this.setCache(cacheKey, parsed);
            return parsed;
        } catch (error) {
            console.error('Failed to generate career details:', error);
            return null;
        }
    }

    /**
     * Get AI insights for a specific college
     */
    async getCollegeInsights(collegeName: string, userProfile: UserProfile): Promise<any> {
        const cacheKey = this.getCacheKey('college_insights', { collegeName, userProfile });
        const cached = this.getFromCache(cacheKey);
        if (cached) return cached;

        const prompt = `Analyze how well "${collegeName}" fits this student profile:
Interests: ${userProfile.interests.join(', ')}
Goals: ${userProfile.careerGoals}

Provide a brief, personalized insight (2-3 sentences) on why this college might be a good or bad fit.
Return JSON: { "insight": "Your insight here", "matchLevel": "High/Medium/Low" }`;

        try {
            const response = await this.callGemini(prompt, 0.6);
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
        return clean;
    }

    /**
     * Check if API key is configured
     */
    isConfigured(): boolean {
        return !!(this.apiKey && this.apiKey !== 'your_api_key_here');
    }
}

// Export singleton instance
export const geminiService = new GeminiService();
export type { UserProfile, QuizQuestion, AptitudeResults, PersonalizedInsight };

