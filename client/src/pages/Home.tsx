import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { startLogin } from "@/const";
import { useEffect } from "react";
import { useLocation } from "wouter";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated && !loading) {
      setLocation("/dashboard");
    }
  }, [isAuthenticated, loading, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-blue-600">📚 StudyAI</h1>
          <Button onClick={() => startLogin()} size="lg">
            Sign In
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-20">
        <div className="text-center max-w-2xl">
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Your AI-Powered Study Companion
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Upload your study materials and let AI help you learn smarter. Generate summaries, flashcards, quizzes, and personalized study schedules.
          </p>
          <Button 
            onClick={() => startLogin()} 
            size="lg" 
            className="text-lg px-8 py-6 bg-blue-600 hover:bg-blue-700"
          >
            Get Started Free
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-20 max-w-6xl">
          <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
            <div className="text-3xl mb-3">📤</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Upload Materials</h3>
            <p className="text-gray-600">Upload PDF, TXT, or DOCX files and organize by subject.</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
            <div className="text-3xl mb-3">✨</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">AI Summaries</h3>
            <p className="text-gray-600">Get instant AI-powered summaries with key concepts.</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
            <div className="text-3xl mb-3">🧠</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Flashcards</h3>
            <p className="text-gray-600">Auto-generate interactive flashcards with progress tracking.</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
            <div className="text-3xl mb-3">❓</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Quizzes</h3>
            <p className="text-gray-600">Test your knowledge with AI-generated interactive quizzes.</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
            <div className="text-3xl mb-3">📅</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Study Schedule</h3>
            <p className="text-gray-600">Get personalized 7-day study plans tailored for you.</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
            <div className="text-3xl mb-3">📊</div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Analytics</h3>
            <p className="text-gray-600">Track your progress with detailed performance analytics.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-6 text-center text-gray-600">
        <p>&copy; 2026 StudyAI. All rights reserved.</p>
      </footer>
    </div>
  );
}
