import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { BookOpen, Target, TrendingUp, Zap } from "lucide-react";
import { trpc } from "@/lib/trpc";

export default function Dashboard() {
  const { data: stats } = trpc.dashboard.getStats.useQuery();

  const chartData = [
    { name: "Quiz 1", score: 75 },
    { name: "Quiz 2", score: 82 },
    { name: "Quiz 3", score: 88 },
    { name: "Quiz 4", score: 85 },
    { name: "Quiz 5", score: 90 },
  ];

  const masteryData = [
    { name: "Mastered", value: stats?.stats?.masteredCount || 0, fill: "#10b981" },
    { name: "Learning", value: (stats?.stats?.totalFlashcards || 0) - (stats?.stats?.masteredCount || 0), fill: "#f59e0b" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-2">Track your learning progress and performance analytics</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Materials</p>
                <p className="text-3xl font-bold text-foreground mt-2">{stats?.totalMaterials || 0}</p>
              </div>
              <BookOpen className="w-10 h-10 text-primary/20" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Quizzes Completed</p>
                <p className="text-3xl font-bold text-foreground mt-2">{stats?.totalQuizzes || 0}</p>
              </div>
              <Target className="w-10 h-10 text-primary/20" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Average Score</p>
                <p className="text-3xl font-bold text-foreground mt-2">{Math.round(parseFloat(stats?.stats?.averageScore?.toString() || "0"))}%</p>
              </div>
              <TrendingUp className="w-10 h-10 text-primary/20" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Flashcards Mastered</p>
                <p className="text-3xl font-bold text-foreground mt-2">{stats?.stats?.masteredCount || 0}</p>
              </div>
              <Zap className="w-10 h-10 text-primary/20" />
            </div>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quiz Score Trend */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Quiz Score Trend</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1f2937",
                    border: "1px solid #374151",
                    borderRadius: "8px",
                    color: "#f3f4f6",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ fill: "#3b82f6", r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Flashcard Mastery */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Flashcard Mastery</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={masteryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {masteryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1f2937",
                    border: "1px solid #374151",
                    borderRadius: "8px",
                    color: "#f3f4f6",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Recent Quiz Attempts</h2>
          <div className="space-y-3">
            {stats?.recentQuizzes && stats.recentQuizzes.length > 0 ? (
              stats.recentQuizzes.map((quiz) => (
                <div key={quiz.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div>
                    <p className="font-medium text-foreground">Quiz - {quiz.quizType.toUpperCase()}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(quiz.completedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">{quiz.score}%</p>
                    <p className="text-xs text-muted-foreground">{quiz.totalQuestions} questions</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-center py-8">No quiz attempts yet</p>
            )}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
