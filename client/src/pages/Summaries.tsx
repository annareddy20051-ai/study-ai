import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, FileText, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

export default function Summaries() {
  const [selectedMaterialId, setSelectedMaterialId] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: materials = [] } = trpc.materials.list.useQuery();
  const generateSummary = trpc.summaries.generate.useMutation();
  const { data: summary } = trpc.summaries.getBySummaryId.useQuery(
    { materialId: selectedMaterialId || 0 },
    { enabled: !!selectedMaterialId }
  );

  const handleGenerateSummary = async (materialId: number) => {
    if (!selectedMaterialId) {
      toast.error("Please select a material first");
      return;
    }

    setIsGenerating(true);
    try {
      // In a real implementation, you would fetch the file content here
      const content = "Sample study material content for summarization";
      
      await generateSummary.mutateAsync({
        materialId,
        content,
      });

      toast.success("Summary generated successfully!");
    } catch (error) {
      toast.error("Failed to generate summary");
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Study Summaries</h1>
          <p className="text-muted-foreground mt-2">Generate AI-powered summaries of your study materials</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Materials List */}
          <div className="lg:col-span-1">
            <Card className="p-4">
              <h2 className="text-lg font-semibold text-foreground mb-4">Your Materials</h2>
              <div className="space-y-2">
                {materials.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No materials uploaded yet</p>
                ) : (
                  materials.map((material) => (
                    <button
                      key={material.id}
                      onClick={() => setSelectedMaterialId(material.id)}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        selectedMaterialId === material.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted hover:bg-muted/80"
                      }`}
                    >
                      <p className="font-medium text-sm">{material.title}</p>
                      <p className="text-xs opacity-75">{material.subject}</p>
                    </button>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Summary Display */}
          <div className="lg:col-span-2">
            {selectedMaterialId ? (
              <Card className="p-6">
                {summary ? (
                  <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-foreground">Summary</h2>
                    <div className="prose prose-sm max-w-none text-foreground">
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{summary.content}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12">
                    <FileText className="w-12 h-12 text-muted-foreground mb-4" />
                    <p className="text-foreground font-medium mb-4">No summary generated yet</p>
                    <Button
                      onClick={() => handleGenerateSummary(selectedMaterialId)}
                      disabled={isGenerating}
                      className="gap-2"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Generate Summary
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </Card>
            ) : (
              <Card className="p-12 flex items-center justify-center">
                <div className="text-center">
                  <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Select a material to view or generate a summary</p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
