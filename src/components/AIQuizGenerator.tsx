import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';
import { Alert, AlertDescription } from './ui/alert';
import { Brain, Clock, Sparkles, Zap, Target, ChevronRight, Lightbulb, TrendingUp, AlertCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { geminiService } from '../utils/geminiService';
import type { QuizQuestion, AptitudeResults, UserProfile, PersonalizedInsight } from '../utils/geminiService';

interface AIQuizGeneratorProps {
  userProfile: UserProfile;
  onQuizComplete: (results: AptitudeResults) => void;
}

export function AIQuizGenerator({ userProfile, onQuizComplete }: AIQuizGeneratorProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isGenerating, setIsGenerating] = useState(true);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(900); // 15 minutes for AI quiz
  const [quizStarted, setQuizStarted] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    generatePersonalizedQuiz();
  }, [userProfile]);

  useEffect(() => {
    if (quizStarted && timeLeft > 0 && currentQuestion < questions.length) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft, quizStarted, currentQuestion, questions.length]);

  const generatePersonalizedQuiz = async () => {
    setIsGenerating(true);
    setGenerationError(null);

    // Check if Gemini API is configured
    if (!geminiService.isConfigured()) {
      setGenerationError('Gemini API key not configured. Please add your API key to the .env.local file.');
      setIsGenerating(false);
      toast.error('API key missing. Check console for instructions.');
      console.error('\n🔑 GEMINI API KEY REQUIRED\n' +
        '1. Get your free API key from: https://aistudio.google.com/apikey\n' +
        '2. Open .env.local file in the project root\n' +
        '3. Replace "your_api_key_here" with your actual API key\n' +
        '4. Restart the dev server\n');
      return;
    }

    try {
      toast.info('🤖 AI is generating your personalized quiz...');

      // Generate quiz using Gemini AI
      const aiQuestions = await geminiService.generateQuizQuestions(userProfile);

      setQuestions(aiQuestions);
      toast.success(`✨ AI generated ${aiQuestions.length} personalized questions!`);

    } catch (error) {
      console.error('Failed to generate quiz:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate quiz';
      setGenerationError(errorMessage);
      toast.error('Failed to generate quiz. Please check your API key and try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAnswer = (questionId: number, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      handleSubmit();
    }
  };

  const prevQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = async () => {
    setIsAnalyzing(true);
    toast.info('🤖 AI is analyzing your answers...');

    try {
      const results = await geminiService.analyzeQuizAnswers(userProfile, questions, answers);
      toast.success('✨ Analysis complete! Here are your personalized insights.');
      onQuizComplete(results);
    } catch (error) {
      console.error('Failed to analyze quiz:', error);
      toast.error('Failed to analyze results. Please try again.');
      setIsAnalyzing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Error state - API key not configured
  if (generationError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-3">
              <p className="font-semibold">{generationError}</p>
              <div className="text-sm space-y-2">
                <p><strong>Setup Instructions:</strong></p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Get your free API key from: <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="underline">Google AI Studio</a></li>
                  <li>Open the <code className="bg-muted px-1 py-0.5 rounded">.env.local</code> file in your project root</li>
                  <li>Replace <code className="bg-muted px-1 py-0.5 rounded">your_api_key_here</code> with your actual API key</li>
                  <li>Restart the development server</li>
                </ol>
              </div>
              <Button onClick={generatePersonalizedQuiz} variant="outline" className="mt-4">
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Loading state
  if (isGenerating) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <Card className="text-center">
          <CardContent className="pt-8 pb-8">
            <div className="space-y-4">
              <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center animate-pulse">
                <Brain className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold">🤖 AI is Generating Your Personalized Quiz</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Google Gemini is analyzing your profile and creating questions tailored specifically for you...
              </p>
              <div className="flex items-center justify-center space-x-2">
                <Sparkles className="h-4 w-4 text-blue-500 animate-pulse" />
                <span className="text-sm">Analyzing interests: {userProfile.interests.join(', ')}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Quiz start screen
  if (!quizStarted) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <Card className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950 dark:to-blue-950">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-20 h-20 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
              <Target className="h-10 w-10 text-white" />
            </div>
            <CardTitle className="text-2xl">🎯 Your AI-Generated Quiz is Ready!</CardTitle>
            <CardDescription className="text-lg">
              Gemini AI created {questions.length} custom questions based on your interests and goals
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
                <Zap className="h-8 w-8 mx-auto mb-2 text-blue-500" />
                <div className="font-semibold">AI-Powered</div>
                <div className="text-sm text-muted-foreground">Questions tailored to you</div>
              </div>
              <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
                <Clock className="h-8 w-8 mx-auto mb-2 text-green-500" />
                <div className="font-semibold">{formatTime(timeLeft)}</div>
                <div className="text-sm text-muted-foreground">Time to complete</div>
              </div>
              <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
                <Brain className="h-8 w-8 mx-auto mb-2 text-purple-500" />
                <div className="font-semibold">{questions.length} Questions</div>
                <div className="text-sm text-muted-foreground">Dynamic difficulty</div>
              </div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg">
              <h4 className="font-medium mb-2">✨ Your Quiz Includes:</h4>
              <ul className="text-sm space-y-1">
                <li>• AI-generated questions based on: {userProfile.interests.slice(0, 3).join(', ')}</li>
                <li>• Dynamic difficulty adjusted for your age and education level</li>
                <li>• Personalized scenarios matching your career goals</li>
                <li>• Real-time AI analysis of your answers</li>
              </ul>
            </div>

            <Button onClick={() => setQuizStarted(true)} className="w-full" size="lg">
              Start Your AI-Powered Quiz
              <ChevronRight className="h-5 w-5 ml-2" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Analyzing state
  if (isAnalyzing) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <Card className="text-center">
          <CardContent className="pt-8 pb-8">
            <div className="space-y-4">
              <div className="mx-auto w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full flex items-center justify-center animate-pulse">
                <TrendingUp className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold">🤖 AI is Analyzing Your Answers</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Gemini is evaluating your responses and generating personalized career insights...
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Quiz questions
  const question = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                AI-Powered Aptitude Assessment
              </CardTitle>
              <CardDescription>
                Question {currentQuestion + 1} of {questions.length} •
                Generated by Gemini AI for {userProfile.interests.slice(0, 2).join(' & ')}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              {formatTime(timeLeft)}
            </div>
          </div>
          <Progress value={progress} className="mt-4" />
        </CardHeader>
      </Card>

      {/* Question */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between mb-2">
            <div className="flex gap-2">
              <Badge variant="outline" className="text-xs">
                {question.category} • {question.adaptiveLevel}
              </Badge>
              {question.difficulty && (
                <Badge
                  variant={question.difficulty === 'easy' ? 'default' : question.difficulty === 'hard' ? 'destructive' : 'secondary'}
                  className="text-xs"
                >
                  {question.difficulty}
                </Badge>
              )}
              {question.questionType && (
                <Badge variant="outline" className="text-xs">
                  {question.questionType === 'mcq' ? '📝' : question.questionType === 'scenario' ? '🎭' : '🤔'} {question.questionType}
                </Badge>
              )}
            </div>
            <Badge variant="secondary" className="text-xs">
              AI Generated
            </Badge>
          </div>
          <CardTitle className="text-xl">
            {question.question}
          </CardTitle>
          {question.hint && (
            <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg flex items-start gap-2">
              <Lightbulb className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-muted-foreground">
                <span className="font-medium">Hint:</span> {question.hint}
              </p>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={answers[question.id] || ""}
            onValueChange={(value) => handleAnswer(question.id, value)}
          >
            {question.options.map((option) => (
              <div key={option.value} className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50">
                <RadioGroupItem value={option.value} id={option.value} />
                <Label htmlFor={option.value} className="flex-1 cursor-pointer">
                  {option.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={prevQuestion}
          disabled={currentQuestion === 0}
        >
          Previous
        </Button>

        <div className="flex gap-2">
          <Button
            onClick={nextQuestion}
            disabled={!answers[question.id]}
          >
            {currentQuestion === questions.length - 1 ? '🤖 Analyze with AI' : 'Next'}
          </Button>
        </div>
      </div>

      {/* Progress indicator */}
      <div className="flex justify-center space-x-2">
        {questions.map((_, index) => (
          <div
            key={index}
            className={`w-3 h-3 rounded-full ${index === currentQuestion
                ? 'bg-primary'
                : answers[questions[index].id]
                  ? 'bg-green-500'
                  : 'bg-muted'
              }`}
          />
        ))}
      </div>
    </div>
  );
}