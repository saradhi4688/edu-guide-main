# 🎓 Edu Guide - AI-Powered Educational Guidance Platform

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Gemini AI (Required)
1. Get your free API key from: **https://aistudio.google.com/apikey**
2. Open `.env.local` and add your key:
   ```env
   VITE_GEMINI_API_KEY=your_actual_api_key_here
   ```

### 3. Start Development Server
```bash
npm run dev
```

### 4. Open in Browser
Navigate to `http://localhost:5173`

---

## ✨ Features

### 🤖 AI-Powered Quiz Generation
- **Dynamic Questions**: Gemini AI generates unique questions based on user profile
- **Personalized Content**: Questions adapt to age, interests, and career goals
- **Real-time Analysis**: AI analyzes answers and provides career insights

### 🎯 Smart Recommendations
- College matching based on AI analysis
- Location-aware suggestions
- Maps, websites, and contact information
- Filter by distance, fees, rating, and medium

### 📊 Comprehensive Insights
- Category-based aptitude scores
- Personalized strength analysis
- Career path recommendations
- Actionable next steps

---

## 📖 Full Documentation

See **[GEMINI_SETUP_GUIDE.md](./GEMINI_SETUP_GUIDE.md)** for:
- Detailed setup instructions
- API usage and limits
- Troubleshooting guide
- Testing checklist
- Feature documentation

---

## 🔑 Important: API Key Required

This application uses **Google Gemini 2.5 Flash** (free tier) for AI features.

**Without an API key**, you'll see an error message with setup instructions.

**Free tier limits**:
- 15 requests/minute
- 1,500 requests/day
- Enough for 600+ quiz generations per day

---

## 🛠️ Tech Stack

- **Frontend**: React + TypeScript + Vite
- **AI**: Google Gemini 2.5 Flash
- **UI**: Radix UI + Tailwind CSS
- **Icons**: Lucide React
- **Notifications**: Sonner

---

## 📁 Project Structure

```
edu-guide-main/
├── src/
│   ├── components/
│   │   ├── AIQuizGenerator.tsx    # AI-powered quiz (NEW)
│   │   ├── AdvancedRecommendationEngine.tsx
│   │   └── ...
│   ├── utils/
│   │   ├── geminiService.ts       # Gemini AI integration (NEW)
│   │   ├── collegeDatabase.ts
│   │   └── ...
│   └── App.tsx
├── .env.local                      # API key configuration (NEW)
├── GEMINI_SETUP_GUIDE.md          # Full documentation (NEW)
└── package.json
```

---

## 🧪 Testing

### Test Quiz Generation:
1. Fill out profile with interests: "space exploration, AI, programming"
2. Click "Generate Quiz"
3. Verify 12 AI-generated questions appear
4. Complete quiz
5. Verify AI analysis provides personalized insights

### Test Recommendations:
1. After quiz completion, click "Find Colleges"
2. Verify colleges appear with distance, ratings, contact info
3. Test maps/website links
4. Test filters (distance, fees, rating)

---

## 🐛 Troubleshooting

### "API key not configured" error
- Check `.env.local` file exists
- Verify API key is correct
- Restart dev server

### Questions not personalized
- Ensure user profile has specific interests
- Verify API key is valid
- Check browser console for errors

### Build errors
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## 📝 License

MIT

---

## 🤝 Contributing

Contributions welcome! Please read the contribution guidelines first.

---

## 📞 Support

For issues or questions:
1. Check [GEMINI_SETUP_GUIDE.md](./GEMINI_SETUP_GUIDE.md)
2. Review browser console for errors
3. Verify API key configuration
4. Check Gemini API status: https://aistudio.google.com/

---

**Built with ❤️ using Google Gemini AI**
