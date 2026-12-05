import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { BookOpen, Search, Filter, TrendingUp, Users, Clock, Loader2, Sparkles } from 'lucide-react';
import { geminiService, UserProfile } from '../utils/geminiService';
import { toast } from 'sonner';

const staticStreams = [
  {
    id: 'science',
    name: 'Science',
    description: 'Mathematics, Physics, Chemistry, Biology',
    icon: '🔬',
    popularity: 85,
    duration: '2 years',
    difficulty: 'High',
    careers: ['Engineering', 'Medicine', 'Research', 'Technology'],
    courses: [
      {
        id: 'pcm',
        name: 'Physics, Chemistry, Mathematics (PCM)',
        description: 'Core subjects for engineering and technology careers',
        subjects: ['Physics', 'Chemistry', 'Mathematics', 'English'],
        eligibility: 'Class 10 with 60% in Science and Math',
        careers: ['Engineering', 'Architecture', 'Computer Science', 'Pilot'],
        colleges: 150,
        averageFees: '₹50,000 - ₹2,00,000'
      },
      {
        id: 'pcb',
        name: 'Physics, Chemistry, Biology (PCB)',
        description: 'Essential for medical and life sciences',
        subjects: ['Physics', 'Chemistry', 'Biology', 'English'],
        eligibility: 'Class 10 with 60% in Science',
        careers: ['Doctor', 'Nurse', 'Pharmacist', 'Biotechnology'],
        colleges: 120,
        averageFees: '₹1,00,000 - ₹15,00,000'
      }
    ]
  },
  {
    id: 'commerce',
    name: 'Commerce',
    description: 'Business, Economics, Accounting, Mathematics',
    icon: '💼',
    popularity: 70,
    duration: '2 years',
    difficulty: 'Medium',
    careers: ['Business', 'Finance', 'Economics', 'Management'],
    courses: [
      {
        id: 'commerce-math',
        name: 'Commerce with Mathematics',
        description: 'Ideal for analytical business careers',
        subjects: ['Accountancy', 'Business Studies', 'Economics', 'Mathematics', 'English'],
        eligibility: 'Class 10 with 50% marks',
        careers: ['CA', 'Finance Analyst', 'Economist', 'Banking'],
        colleges: 200,
        averageFees: '₹20,000 - ₹1,00,000'
      },
      {
        id: 'commerce-no-math',
        name: 'Commerce without Mathematics',
        description: 'Focus on business and social aspects',
        subjects: ['Accountancy', 'Business Studies', 'Economics', 'Physical Education', 'English'],
        eligibility: 'Class 10 with 50% marks',
        careers: ['Business Management', 'Marketing', 'HR', 'Journalism'],
        colleges: 180,
        averageFees: '₹15,000 - ₹80,000'
      }
    ]
  },
  {
    id: 'arts',
    name: 'Arts/Humanities',
    description: 'Literature, History, Psychology, Political Science',
    icon: '🎨',
    popularity: 60,
    duration: '2 years',
    difficulty: 'Medium',
    careers: ['Civil Services', 'Teaching', 'Media', 'Social Work'],
    courses: [
      {
        id: 'arts-humanities',
        name: 'Arts & Humanities',
        description: 'Explore human culture, society, and creative expression',
        subjects: ['History', 'Political Science', 'Psychology', 'English', 'Geography'],
        eligibility: 'Class 10 with 45% marks',
        careers: ['IAS/IPS', 'Lawyer', 'Teacher', 'Journalist'],
        colleges: 300,
        averageFees: '₹10,000 - ₹60,000'
      }
    ]
  }
];

export function Streams() {
  const [selectedStream, setSelectedStream] = useState('science');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [streamsData, setStreamsData] = useState(staticStreams);
  const [loading, setLoading] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);

  useEffect(() => {
    fetchStreams();
  }, []);

  const fetchStreams = async () => {
    const userData = localStorage.getItem('user_data');
    if (!userData) return;

    const parsedUser = JSON.parse(userData);
    if (!parsedUser.profileData && !parsedUser.interests) return; // Need at least some profile data

    // Construct a user profile object if needed
    const userProfile: UserProfile = parsedUser.profileData || {
      age: 16, // default
      educationLevel: 'High School',
      location: '',
      interests: parsedUser.interests || [],
      careerGoals: '',
      preferredLearningStyle: 'visual',
      timeCommitment: 'moderate',
      budgetRange: 'moderate',
      specificSubjects: []
    };

    setLoading(true);
    try {
      if (geminiService.isConfigured()) {
        const aiStreams = await geminiService.generateStreamsAndCourses(userProfile);
        if (aiStreams && aiStreams.length > 0) {
          setStreamsData(aiStreams);
          setAiEnabled(true);
          // Set initial selection to first stream
          if (aiStreams[0]?.id) setSelectedStream(aiStreams[0].id);
          toast.success('AI has personalized your streams!');
        }
      }
    } catch (error) {
      console.error('Error fetching AI streams:', error);
      // Fallback to static data is automatic as it's the initial state
    } finally {
      setLoading(false);
    }
  };

  const selectedStreamData = streamsData.find(stream => stream.id === selectedStream) || streamsData[0];

  const filteredCourses = selectedStreamData?.courses?.filter((course: any) => {
    const matchesSearch = course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.description.toLowerCase().includes(searchTerm.toLowerCase());

    if (filterBy === 'all') return matchesSearch;
    // Adapt filter logic for AI data which might not have 'colleges' count or 'averageFees' in same format
    // Simple fallback logic
    return matchesSearch;
  }) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            Streams & Courses
            {aiEnabled && <Sparkles className="h-6 w-6 text-purple-600 animate-pulse" />}
          </h1>
          <p className="text-muted-foreground">
            {aiEnabled
              ? "AI-curated academic paths based on your profile"
              : "Explore different academic paths and find the right fit for your interests"}
          </p>
        </div>
        {loading && (
          <div className="flex items-center text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Personalizing...
          </div>
        )}
      </div>

      {/* Stream Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {streamsData.map((stream) => (
          <Card
            key={stream.id}
            className={`cursor-pointer transition-all hover:shadow-md ${selectedStream === stream.id ? 'border-primary shadow-md' : ''
              }`}
            onClick={() => setSelectedStream(stream.id)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="text-2xl">{stream.icon}</div>
                {stream.popularity && (
                  <Badge variant="outline">
                    {stream.popularity}% match
                  </Badge>
                )}
              </div>
              <CardTitle className="text-lg">{stream.name}</CardTitle>
              <CardDescription className="text-sm line-clamp-2">
                {stream.description}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm text-muted-foreground">
                {stream.duration && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3" />
                    {stream.duration}
                  </div>
                )}
                {stream.difficulty && (
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-3 w-3" />
                    {stream.difficulty}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Users className="h-3 w-3" />
                  {stream.courses?.length || 0} courses
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Selected Stream Details */}
      {selectedStreamData && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <span className="text-2xl">{selectedStreamData.icon}</span>
                    {selectedStreamData.name} Stream
                  </CardTitle>
                  <CardDescription>
                    Popular career paths: {selectedStreamData.careers?.join(', ')}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Filters and Search */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search courses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={filterBy} onValueChange={setFilterBy}>
              <SelectTrigger className="w-full sm:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Courses</SelectItem>
                <SelectItem value="high-demand">High Demand</SelectItem>
                <SelectItem value="affordable">Most Affordable</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Courses List */}
          <div className="space-y-4">
            {filteredCourses.map((course: any) => (
              <Card key={course.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-xl">{course.name}</CardTitle>
                      <CardDescription className="mt-1">
                        {course.description}
                      </CardDescription>
                    </div>
                    {course.colleges && (
                      <Badge variant="outline">
                        {course.colleges} colleges
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Subjects */}
                  <div>
                    <h4 className="font-medium mb-2">Core Subjects:</h4>
                    <div className="flex flex-wrap gap-2">
                      {course.subjects?.map((subject: string) => (
                        <Badge key={subject} variant="secondary">
                          {subject}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Career Options */}
                  <div>
                    <h4 className="font-medium mb-2">Career Opportunities:</h4>
                    <div className="flex flex-wrap gap-2">
                      {course.careers?.map((career: string) => (
                        <Badge key={career} variant="outline">
                          {career}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Course Details */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                    {course.eligibility && (
                      <div>
                        <h5 className="font-medium text-sm">Eligibility</h5>
                        <p className="text-sm text-muted-foreground">{course.eligibility}</p>
                      </div>
                    )}
                    {course.averageFees && (
                      <div>
                        <h5 className="font-medium text-sm">Average Fees</h5>
                        <p className="text-sm text-muted-foreground">{course.averageFees}</p>
                      </div>
                    )}
                    {course.duration && (
                      <div>
                        <h5 className="font-medium text-sm">Duration</h5>
                        <p className="text-sm text-muted-foreground">{course.duration}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button size="sm">
                      Find Colleges
                    </Button>
                    <Button variant="outline" size="sm">
                      Compare Courses
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredCourses.length === 0 && (
            <Card>
              <CardContent className="text-center py-8">
                <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No courses found</h3>
                <p className="text-muted-foreground">
                  Try adjusting your search terms or filters
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}