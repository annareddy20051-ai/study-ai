import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Sparkles, ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

export default function Flashcards() {
  const [selectedSetId, setSelectedSetId] = useState<number | null>(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: sets = [] } = trpc.flashcards.listSets.useQuery();
  const { data: cardSet } = trpc.flashcards.getSet.useQuery(
    { setId: selectedSetId || 0 },
    { enabled: !!selectedSetId }
  );
  const generateFlashcards = trpc.flashcards.generate.useMutation();
  const updateProgress = trpc.flashcards.updateProgress.useMutation();

  const currentCard = cardSet?.cards?.[currentCardIndex];

  const handleGenerateFlashcards = async (materialId: number) => {
    setIsGenerating(true);
    try {
      const content = "Sample study material content for flashcard generation";
      
      await generateFlashcards.mutateAsync({
        materialId,
        content,
      });

      toast.success("Flashcards generated successfully!");
    } catch (error) {
      toast.error("Failed to generate flashcards");
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleMastered = async () => {
    if (!currentCard) return;
    
    await updateProgress.mutateAsync({
      cardId: currentCard.id,
      mastered: !currentCard.mastered,
    });

    toast.success(currentCard.mastered ? "Marked as learning" : "Marked as mastered!");
  };

  const handleNext = () => {
    if (cardSet?.cards && currentCardIndex < cardSet.cards.length - 1) {
      setCurrentCardIndex(currentCardIndex + 1);
      setIsFlipped(false);
    }
  };

  const handlePrev = () => {
    if (currentCardIndex > 0) {
      setCurrentCardIndex(currentCardIndex - 1);
      setIsFlipped(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Flashcards</h1>
          <p className="text-muted-foreground mt-2">Study with AI-generated flashcard sets</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Flashcard Sets List */}
          <div className="lg:col-span-1">
            <Card className="p-4">
              <h2 className="text-lg font-semibold text-foreground mb-4">Your Sets</h2>
              <div className="space-y-2">
                {sets.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No flashcard sets yet</p>
                ) : (
                  sets.map((set) => (
                    <button
                      key={set.id}
                      onClick={() => {
                        setSelectedSetId(set.id);
                        setCurrentCardIndex(0);
                        setIsFlipped(false);
                      }}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        selectedSetId === set.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted hover:bg-muted/80"
                      }`}
                    >
                      <p className="font-medium text-sm">{set.title}</p>
                      <p className="text-xs opacity-75">{set.cardCount} cards</p>
                    </button>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Flashcard Study Area */}
          <div className="lg:col-span-2">
            {selectedSetId && cardSet ? (
              <div className="space-y-6">
                {/* Flip Card */}
                <div
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="cursor-pointer h-64 perspective"
                >
                  <Card
                    className={`h-full flex items-center justify-center p-8 transition-all transform ${
                      isFlipped ? "bg-primary text-primary-foreground" : "bg-card"
                    }`}
                  >
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground mb-2 opacity-75">
                        {isFlipped ? "Answer" : "Question"}
                      </p>
                      <p className="text-xl font-semibold">
                        {isFlipped ? currentCard?.answer : currentCard?.question}
                      </p>
                      <p className="text-xs mt-4 opacity-50">Click to flip</p>
                    </div>
                  </Card>
                </div>

                {/* Progress and Controls */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Card {currentCardIndex + 1} of {cardSet.cards?.length || 0}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handlePrev}
                        disabled={currentCardIndex === 0}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleNext}
                        disabled={currentCardIndex === (cardSet.cards?.length || 0) - 1}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant={currentCard?.mastered ? "default" : "outline"}
                      onClick={handleMastered}
                      className="flex-1"
                    >
                      {currentCard?.mastered ? "✓ Mastered" : "Mark as Mastered"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCurrentCardIndex(0);
                        setIsFlipped(false);
                      }}
                    >
                      <RotateCw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <Card className="p-12 flex items-center justify-center">
                <div className="text-center">
                  <Sparkles className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Select a flashcard set to start studying</p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
