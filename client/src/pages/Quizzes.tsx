import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Sparkles, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

export default function Quizzes() {
  const [selectedMaterialId, setSelectedMaterialId] = useState<number | null>(null);
  const [quizType, setQuizType] = useState<"mcq" | "truefalse" | "shortanswer">("mcq");
  const [questionCount, setQuestionCount] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState<any>(null);

  const { data: materials = [] } = trpc.materials.list.useQuery();
  const [quiz, setQuiz] = useState<any>(null);
  const generateQuiz = trpc.quizzes.generate.useMutation();
  const submitQuiz = trpc.quizzes.submit.useMutation();

  const handleGenerateQuiz = async () => {
    if (!selectedMaterialId) {
      toast.error("Please select a material first");
      return;
    }

    setIsGenerating(true);
    try {
      const content = "Sample study material content for quiz generation";
      
      const result = await generateQuiz.mutateAsync({
        materialId: selectedMaterialId,
        content,
        quizType,
        questionCount,
      });

      setQuiz(result);
      setCurrentQuestionIndex(0);
      setUserAnswers({});
      setShowResults(false);
      toast.success("Quiz generated successfully!");
    } catch (error) {
      toast.error("Failed to generate quiz");
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!quiz?.sessionId) return;

    try {
      const answers = Object.entries(userAnswers).map(([qId, answer]) => ({
        questionId: parseInt(qId),
        answer,
      }));

      const result = await submitQuiz.mutateAsync({
        sessionId: quiz.sessionId,
        answers,
      });

      setResults(result);
      setShowResults(true);
      toast.success("Quiz submitted successfully!");
    } catch (error) {
      toast.error("Failed to submit quiz");
      console.error(error);
    }
  };

  const currentQuestion = quiz?.questions?.[currentQuestionIndex];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Interactive Quizzes</h1>
          <p className="text-muted-foreground mt-2">Test your knowledge with AI-generated quizzes</p>
        </div>

        {!quiz || showResults ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Quiz Setup */}
            <div className="lg:col-span-1">
              <Card className="p-6 space-y-4">
                <h2 className="text-lg font-semibold text-foreground">Quiz Settings</h2>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Material</label>
                  <select
                    value={selectedMaterialId || ""}
                    onChange={(e) => setSelectedMaterialId(parseInt(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="">Select a material</option>
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Quiz Type</label>
                  <select
                    value={quizType}
                    onChange={(e) => setQuizType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="mcq">Multiple Choice</option>
                    <option value="truefalse">True/False</option>
                    <option value="shortanswer">Short Answer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Questions: {questionCount}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    value={questionCount}
                    onChange={(e) => setQuestionCount(parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>

                <Button
                  onClick={handleGenerateQuiz}
                  disabled={!selectedMaterialId || isGenerating}
                  className="w-full gap-2"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate Quiz
                    </>
                  )}
                </Button>
              </Card>
            </div>

            {/* Results Display */}
            {showResults && results && (
              <div className="lg:col-span-2">
                <Card className="p-8">
                  <div className="text-center space-y-6">
                    <div className="text-6xl font-bold text-primary">{results.score}%</div>
                    <div>
                      <p className="text-lg font-semibold text-foreground">
                        You got {results.correctCount} out of {results.totalQuestions} correct
                      </p>
                      <p className="text-muted-foreground mt-2">
                        {results.score >= 80
                          ? "Excellent performance!"
                          : results.score >= 60
                          ? "Good job! Keep practicing."
                          : "Keep studying to improve!"}
                      </p>
                    </div>
                    <Button
                      onClick={() => {
                        setShowResults(false);
                        setUserAnswers({});
                        setCurrentQuestionIndex(0);
                      }}
                      className="w-full"
                    >
                      Take Another Quiz
                    </Button>
                  </div>
                </Card>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Progress */}
            <div className="lg:col-span-1">
              <Card className="p-6">
                <h2 className="text-lg font-semibold text-foreground mb-4">Progress</h2>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Question</span>
                    <span className="font-medium">{currentQuestionIndex + 1} / {quiz?.questions?.length}</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-all"
                      style={{
                        width: `${((currentQuestionIndex + 1) / (quiz?.questions?.length || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </Card>
            </div>

            {/* Question */}
            {currentQuestion && (
              <div className="lg:col-span-2">
                <Card className="p-8 space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold text-foreground mb-4">{currentQuestion.question}</h2>

                    {quizType === "mcq" && currentQuestion.options && (
                      <div className="space-y-2">
                        {currentQuestion.options.map((option: string, idx: number) => (
                          <button
                            key={idx}
                            onClick={() =>
                              setUserAnswers({
                                ...userAnswers,
                                [currentQuestion.id]: option,
                              })
                            }
                            className={`w-full p-3 rounded-lg border-2 transition-colors text-left ${
                              userAnswers[currentQuestion.id] === option
                                ? "border-primary bg-primary/10"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <span className="font-medium">{option}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {quizType === "truefalse" && (
                      <div className="flex gap-4">
                        {["true", "false"].map((option) => (
                          <button
                            key={option}
                            onClick={() =>
                              setUserAnswers({
                                ...userAnswers,
                                [currentQuestion.id]: option,
                              })
                            }
                            className={`flex-1 p-3 rounded-lg border-2 transition-colors font-medium ${
                              userAnswers[currentQuestion.id] === option
                                ? "border-primary bg-primary/10"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            {option.charAt(0).toUpperCase() + option.slice(1)}
                          </button>
                        ))}
                      </div>
                    )}

                    {quizType === "shortanswer" && (
                      <input
                        type="text"
                        value={userAnswers[currentQuestion.id] || ""}
                        onChange={(e) =>
                          setUserAnswers({
                            ...userAnswers,
                            [currentQuestion.id]: e.target.value,
                          })
                        }
                        placeholder="Type your answer..."
                        className="w-full px-4 py-2 rounded-lg border border-border bg-background text-foreground"
                      />
                    )}
                  </div>

                  <div className="flex gap-4">
                    <Button
                      variant="outline"
                      onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                      disabled={currentQuestionIndex === 0}
                    >
                      Previous
                    </Button>

                    {currentQuestionIndex === (quiz?.questions?.length || 0) - 1 ? (
                      <Button
                        onClick={handleSubmitQuiz}
                        className="flex-1"
                      >
                        Submit Quiz
                      </Button>
                    ) : (
                      <Button
                        onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
                        className="flex-1"
                      >
                        Next
                      </Button>
                    )}
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
