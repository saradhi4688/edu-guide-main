# EduGuide: Product and Technical Explanation

## 1. What EduGuide Solves

EduGuide is an educational guidance platform for students who need to make several connected decisions: which subjects to study, which careers fit their strengths, which courses are realistic for their goals and budget, and which colleges are worth considering.

The real-world problem is not a lack of information. It is that information is fragmented, difficult to compare, and often not personalized. Students may choose a stream because of social pressure, overlook suitable careers, miss admission deadlines, or spend time researching colleges that do not match their location, fees, course interests, or academic profile.

EduGuide addresses this by turning the process into a guided decision journey:

1. A student records their academic background, interests, strengths, location, learning style, budget, and goals.
2. The platform uses that context to generate and evaluate an aptitude assessment.
3. The results become a personal evidence base for recommendations.
4. Students can explore streams, courses, careers, and colleges using filters and location-aware comparisons.
5. Their quiz results, preferences, searches, and saved choices remain available for follow-up decisions.

The goal is not to make one irreversible decision for the student. The goal is to reduce uncertainty, explain why an option may fit, and give the student practical next steps.

## 2. Main User Journey

### Authentication and profile context

The application starts with authentication. Students can sign up or log in through Supabase Auth. The session is persisted, and the authenticated user is used to load profile information and personalize the application. The app also supports a configured demo mode for demonstrations and development.

The profile is the foundation of personalization. It includes:

- Name, age, class or education level, school, city, and state
- Preferred stream
- Interests and strengths
- Language preference
- Career goals, learning style, time commitment, budget range, and specific subjects in the guided aptitude flow

Profile completion is calculated from these fields. This gives the student a visible indication of how much information is available for meaningful recommendations.

### From assessment to action

The aptitude flow is deliberately multi-stage. The student first supplies context, then receives an AI-generated quiz, then receives analysis and recommendations. This prevents generic questions from being treated as if they were equally useful for every learner.

After results are generated, the student can retake the assessment, find nearby colleges for a recommended course, view saved colleges, request counseling, and share results where the browser supports sharing.

## 3. Essential Sidebar Features

The following are the features in the Sidebar's **Essentials** section. These are the core product workflows and are explained in detail below.

### 3.1 Dashboard

The Dashboard is the student's personalized starting point rather than a static landing screen. On load, it requests alerts, recommendations, quiz data, and achievements in parallel. The responses are combined into a single view of the student's current journey.

Dynamic behavior includes:

- Loading the latest profile completion state
- Showing recommendations and alerts returned by the API or fallback data
- Transforming quiz subject scores into a skill-distribution visualization
- Grouping quiz interests into college-interest categories
- Generating achievement states from quiz performance, completed quizzes, and the breadth of assessed subjects
- Linking the student directly to high-value next actions such as completing the profile, taking the quiz, opening recommendations, and finding colleges
- Tracking dashboard views and navigation events through lightweight telemetry
- Expanding or collapsing additional dashboard information with local component state

This solves the problem of students not knowing what to do next. Instead of forcing them to search the entire platform, the Dashboard turns their current data into a prioritized set of actions.

### 3.2 Profile

The Profile page is an editable data collection workflow. It loads the student's existing profile, lets them update information across Basic Info, Academic, Interests, and Preferences tabs, and calculates completion as fields change.

The page dynamically supports:

- Controlled text inputs, selects, and interest/strength checkboxes
- Profile completion progress based on required fields and selected interests and strengths
- Saving the profile to the authenticated user context and backend API
- Marking the profile complete when the completion threshold is reached
- Persisting the selected interface language with the profile update
- Success and failure feedback through toast notifications

This addresses incomplete or inaccurate guidance caused by missing context. Students can progressively improve their profile instead of completing a long one-time form before receiving any value.

### 3.3 Aptitude Quiz

The Aptitude Quiz is the main personalization engine. It begins with a guided profile setup, attempts to improve the student's location using browser geolocation and reverse geocoding, and then passes the profile to the AI quiz generator.

#### AI-generated assessment

`geminiService` uses Google Gemini 2.5 Flash to generate exactly twelve questions based on the student's age, education level, interests, career goals, learning style, and location. The generated assessment is designed to mix:

- Logical and technical questions
- Creative and innovation questions
- Analytical reasoning
- Leadership and business situations
- Scientific and research thinking
- Empathy and service scenarios
- Practical skills

The service also requests a progression of easy, moderate, and hard questions, multiple question types, contextual relevance, and hints. The result is normalized into the application's internal question format.

#### Interactive assessment behavior

During the quiz, the interface maintains the current question, selected answers, progress, and a fifteen-minute countdown. Students can move forward and backward, see question category and difficulty, and submit the assessment for analysis.

Gemini then analyzes the answers and produces:

- Category scores
- Personalized strength insights
- Career alignment values
- Recommended career paths
- A confidence score
- Actionable next steps
- A detailed analysis of strengths and development areas

#### Persistence and follow-up

Completed results are saved in the local data store with the user ID, timestamp, scores, insights, recommended paths, and location when available. If location access is denied, the result is still saved without coordinates. This keeps the educational workflow usable even when a browser permission is unavailable.

The assessment helps solve a common guidance problem: students are often matched to careers using marks or broad categories alone. EduGuide combines self-described interests, behavioral answers, learning preferences, constraints, and location to produce more explainable guidance.

### 3.4 Smart Recommendations

Smart Recommendations combines the student's profile with college and course data to produce ranked matches. The recommendation result can include the matched college, course, distance, rating, fees, availability, score breakdown, sources, and a written rationale.

The recommendation engine dynamically supports:

- Browser GPS location when permission is granted
- IP-based location as a fallback
- A default location when location services are unavailable
- Reverse geocoding into a readable place name
- Filtering by maximum distance, maximum fees, minimum rating, and medium
- Sorting by match score, distance, or fees
- Pagination for larger result sets
- Ten-minute local caching keyed by user, location, and filters
- Saving and unsaving a college-course combination
- Thumbs-up or thumbs-down feedback for a recommendation
- A debug view showing candidate sets and scoring weights when enabled
- Updating the student's location through a manual location flow

The ranking design addresses a practical problem with generic college lists: a highly rated institution is not automatically a good option if it is too far away, unaffordable, unavailable, or offers the wrong course. The score breakdown makes the recommendation more transparent and gives the student factors they can evaluate.

### 3.5 Streams & Courses

Streams & Courses helps students understand the academic choices that come before a degree or career. The page allows the student to select a stream, search its courses, inspect subjects and eligibility, and compare course-related details such as duration, difficulty, career outcomes, college count, and average fees.

When a profile is available and Gemini is configured, the page requests AI-curated streams and courses using that profile. The interface replaces the initial stream data with the personalized response and identifies that AI personalization is active. When AI is unavailable or the request fails, the page continues with its built-in course data.

This solves the subject-selection problem by connecting a stream to its likely subjects, eligibility requirements, careers, cost range, and duration instead of presenting stream names without context.

### 3.6 College Finder

College Finder provides a practical search and comparison workflow over the college data source. It can load college data from the API and fall back to the local college database if the request fails.

Students can dynamically:

- Search by college name, city, or course
- Filter by state, institution type, course, and category
- Request their current location
- Limit results to colleges within a selected distance
- Sort nearby results by calculated distance, or otherwise by rating
- View ratings, reviews, fees, courses, facilities, placement information, contact details, and website links
- Save or remove colleges for later review
- Open analytics views that compare college distributions and placement or fee-related data

Distances are calculated from latitude and longitude using the Earth's radius, so the nearby filter is based on geographic distance rather than a rough text match. The location workflow handles permission denial and unavailable browser services with a fallback so that college search does not become unusable.

This feature targets the research overload students and families face when comparing institutions. It reduces the search space according to constraints that matter in real decisions: distance, affordability, course availability, quality signals, and outcomes.

### 3.7 Explore Colleges

Explore Colleges is the broader data-exploration view for institution discovery. Unlike the nearby-oriented College Finder, it queries the Supabase PostgREST `colleges` table with server-side filters and pagination.

Its dynamic workflow includes:

- Fetching filter options for states, districts, college types, university names, and university types
- Building query parameters from the selected filters
- Filtering by establishment year range
- Requesting a page of records with a range header
- Reading the exact total from the `Content-Range` response header
- Searching college names within the current result page
- Moving between pages while preserving the active filters
- Showing loading, error, and retry states

This solves a scale problem. A student can explore a large institutional dataset without downloading every record at once, while the server performs the broad filtering and pagination work.

### 3.8 Career Paths

Career Paths translates interests and aptitude direction into possible professional routes. It loads a baseline set of career paths and, when profile data and Gemini are available, asks Gemini to generate a more relevant set for the student.

The page dynamically supports:

- Search by career title or field
- Filtering by field
- AI-generated career lists based on profile information
- A clear indicator when the visible list is AI-generated
- Opening a detailed career view and returning to the browse view
- Showing salary ranges, demand, growth, education, examinations, and relevant skills
- Presenting a roadmap from education to employment through the detailed career component

This addresses the gap between choosing a course and understanding where it can lead. Students can compare routes using education requirements, skills, entrance exams, expected growth, and possible employers rather than selecting a career from a name alone.

## 4. Other Sidebar Sections

The remaining Sidebar items are placed under **More features** and are only listed here as requested: Awareness Center, Knowledge Quiz, Achievements, Financial Aid, Mentorship, Progress Tracker, Skill Gap Analysis, For Parents, Predictive Analytics, and Alerts. The Sidebar also conditionally shows an Admin link for users with the admin role.

## 5. Technical Architecture and Stack

### Frontend

- **React 18**: Component-based user interface and state-driven interaction
- **TypeScript**: Typed component props, quiz structures, college records, API results, and user profiles
- **Vite**: Development server and production bundling
- **React Router**: Route-based navigation and protected application routes
- **React lazy loading and Suspense**: Route components are loaded on demand to reduce the initial bundle
- **Tailwind CSS**: Utility-based responsive layout and styling
- **Radix UI primitives**: Accessible tabs, selects, dialogs, checkboxes, progress controls, tooltips, and other interaction foundations
- **Lucide React**: Consistent interface icons
- **Recharts**: Dashboard and college analytics visualizations
- **Sonner**: Toast notifications for progress, errors, and completed actions

### AI and data services

- **Google Gemini 2.5 Flash**: Personalized quiz generation, answer analysis, stream/course personalization, and career path personalization
- **`@google/generative-ai`**: Official client SDK used by `geminiService`
- **Supabase Auth**: Signup, login, session persistence, email verification flow, and authenticated user context
- **Supabase Edge Function API**: Backend endpoints for profiles, quizzes, recommendations, alerts, and college data access
- **Supabase PostgREST**: Paginated and filtered access to the broader college dataset in Explore Colleges
- **OpenStreetMap Nominatim and IP geolocation services**: Human-readable reverse geocoding and fallback location support
- **Browser Geolocation API**: Permission-based device location for nearby and location-aware recommendations

### Client-side state and reliability

- React state and effects manage forms, loading states, filters, pagination, quiz progress, modals, and view transitions.
- `localStorage` stores the current user snapshot, access token, quiz results, user preferences, search history, saved colleges, saved recommendations, and recommendation feedback.
- API calls use authentication headers when a real access token exists.
- The API client has a timeout-aware XHR/fetch strategy and falls back to demo data for offline mode, temporary tokens, network failures, or unavailable backend responses.
- Gemini responses are cached in memory for five minutes, while recommendation responses are cached locally for ten minutes using location and filter values in the cache key.
- Error boundaries, loading placeholders, retry buttons, toast messages, and fallback datasets keep the main workflows usable when external services are slow or unavailable.

## 6. Why This Approach Works

EduGuide combines three kinds of guidance that are usually separated:

- **Self-knowledge**: interests, strengths, learning style, goals, and aptitude results
- **Opportunity knowledge**: streams, courses, careers, colleges, fees, distance, and outcomes
- **Decision support**: rankings, filters, explanations, saved options, alerts, and next actions

The result is a feedback loop. Better profile data improves the assessment; better assessment evidence improves recommendations; saved choices and searches make the next session more actionable. Location, budget, eligibility, and language preferences help keep the recommendations closer to the student's real circumstances.

The platform is also designed for gradual adoption. A student can browse courses or colleges first, complete a profile later, take the AI assessment when ready, and continue using fallback data when an external API is not available.

## 7. Current Implementation Notes

The application is production-oriented but still contains demo and seeded-data paths. Some dashboard values, alerts, career records, and local college records are predefined examples, while AI-generated content and Supabase-backed responses are dynamic when their services and configuration are available. Gemini features require `VITE_GEMINI_API_KEY` in `.env.local`; Supabase-backed behavior requires the configured project credentials and deployed endpoints.

This distinction is important when evaluating the product: the interaction model and fallback behavior are implemented, but the freshness and completeness of recommendations depend on the configured data sources.
