import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { DetailedCareerPath } from './DetailedCareerPath';
import {
  TrendingUp,
  Search,
  IndianRupee,
  ArrowRight,
  Sparkles,
  Loader2,
  BookOpen
} from 'lucide-react';
import { toast } from 'sonner';
import { geminiService, UserProfile } from '../utils/geminiService';

const staticCareerPaths = [
  {
    id: 'software-engineer',
    title: 'Software Engineer/Developer',
    field: 'Technology',
    salary: '₹4-25 LPA',
    demand: 'Very High',
    growth: '+15% annually',
    education: {
      degree: 'B.Tech/B.E. Computer Science, BCA, MCA',
      duration: '3-4 years',
      skills: ['Programming', 'Problem Solving', 'System Design']
    },
    exams: ['JEE Main', 'JEE Advanced', 'BITSAT'],
    companies: ['Google', 'Microsoft', 'Amazon', 'TCS']
  },
  {
    id: 'doctor',
    title: 'Medical Doctor',
    field: 'Healthcare',
    salary: '₹6-30 LPA',
    demand: 'High',
    growth: '+7% annually',
    education: {
      degree: 'MBBS, MD/MS (Specialization)',
      duration: '5.5-8 years',
      skills: ['Medical Knowledge', 'Patient Care', 'Decision Making']
    },
    exams: ['NEET UG', 'NEET PG'],
    companies: ['Apollo', 'Fortis', 'AIIMS']
  },
  {
    id: 'data-scientist',
    title: 'Data Scientist',
    field: 'Technology',
    salary: '₹8-35 LPA',
    demand: 'Extremely High',
    growth: '+25% annually',
    education: {
      degree: 'B.Tech/M.Sc Statistics/CS',
      duration: '4-6 years',
      skills: ['Statistics', 'Machine Learning', 'Python']
    },
    exams: ['GATE', 'ISI Entrance'],
    companies: ['Google', 'Amazon', 'Fractal', 'MuSigma']
  }
];

export function CareerPaths() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedField, setSelectedField] = useState('all');
  const [selectedCareerTitle, setSelectedCareerTitle] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeView, setActiveView] = useState<'browse' | 'detailed'>('browse');

  const [careerPathsData, setCareerPathsData] = useState<any[]>(staticCareerPaths);
  const [userProfile, setUserProfile] = useState<UserProfile | undefined>(undefined);
  const [isAiGenerated, setIsAiGenerated] = useState(false);

  useEffect(() => {
    fetchCareerPaths();
  }, []);

  const fetchCareerPaths = async () => {
    const userData = localStorage.getItem('user_data');
    if (!userData) return;

    const parsedUser = JSON.parse(userData);
    if (!parsedUser.profileData && !parsedUser.interests) return;

    // Construct a user profile object
    const profile: UserProfile = parsedUser.profileData || {
      age: 16,
      educationLevel: 'High School',
      location: '',
      interests: parsedUser.interests || [],
      careerGoals: '',
      preferredLearningStyle: 'visual',
      timeCommitment: 'moderate',
      budgetRange: 'moderate',
      specificSubjects: []
    };
    setUserProfile(profile);

    setLoading(true);
    try {
      if (geminiService.isConfigured()) {
        const aiPaths = await geminiService.generateCareerPaths(profile);
        if (aiPaths && aiPaths.length > 0) {
          setCareerPathsData(aiPaths);
          setIsAiGenerated(true);
          toast.success('AI has unified career paths for you!');
        }
      }
    } catch (error) {
      console.error('Error fetching AI career paths:', error);
    } finally {
      setLoading(false);
    }
  };

  const fields = Array.from(new Set(careerPathsData.map(career => career.field)));

  const filteredCareers = careerPathsData.filter(career => {
    const matchesSearch = career.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      career.field.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesField = selectedField === 'all' || career.field === selectedField;

    return matchesSearch && matchesField;
  });

  if (activeView === 'detailed' && selectedCareerTitle) {
    return (
      <div className="space-y-4">
        <Button
          variant="outline"
          onClick={() => {
            setActiveView('browse');
            setSelectedCareerTitle(null);
          }}
        >
          ← Back to Career Paths
        </Button>
        <DetailedCareerPath careerType={selectedCareerTitle} userProfile={userProfile} />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            Career Paths
            {isAiGenerated && <Sparkles className="h-6 w-6 text-purple-600 animate-pulse" />}
          </h1>
          <p className="text-muted-foreground">
            {isAiGenerated
              ? "Personalized career roadmaps designed just for you"
              : "Explore career options with detailed roadmaps from education to employment"}
          </p>
        </div>
        {loading && (
          <div className="flex items-center text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Planning careers...
          </div>
        )}
      </div>

      {activeView === 'browse' && (
        <>
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search careers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={selectedField} onValueChange={setSelectedField}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="All Fields" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Fields</SelectItem>
                {fields.map((field: any) => (
                  <SelectItem key={field} value={field}>{field}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Career Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCareers.map((career: any, index: number) => (
              <Card
                key={career.id || index}
                className="cursor-pointer hover:shadow-lg transition-all hover:scale-105"
                onClick={() => {
                  setSelectedCareerTitle(career.title);
                  setActiveView('detailed');
                }}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{career.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {career.field}
                      </CardDescription>
                    </div>
                    {career.demand && (
                      <Badge
                        variant={career.demand.includes('High') ? 'default' : 'outline'}
                      >
                        {career.demand}
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    {career.salary && (
                      <div className="flex items-center gap-2">
                        <IndianRupee className="h-3 w-3 text-green-600" />
                        <span className="font-medium">{career.salary}</span>
                      </div>
                    )}
                    {career.growth && (
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-3 w-3 text-blue-600" />
                        <span className="text-muted-foreground">{career.growth}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="font-medium text-sm mb-2">Required Education:</h4>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {career.education?.degree || 'See details'}
                    </p>
                  </div>

                  {career.education?.skills && (
                    <div>
                      <h4 className="font-medium text-sm mb-2">Key Skills:</h4>
                      <div className="flex flex-wrap gap-1">
                        {career.education.skills.slice(0, 3).map((skill: string) => (
                          <Badge key={skill} variant="outline" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button
                    className="w-full"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCareerTitle(career.title);
                      setActiveView('detailed');
                    }}
                  >
                    View Detailed Path <ArrowRight className="ml-2 h-3 w-3" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {filteredCareers.length === 0 && activeView === 'browse' && (
        <Card>
          <CardContent className="text-center py-12">
            <TrendingUp className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-medium mb-2">No careers found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search terms or field filter
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}