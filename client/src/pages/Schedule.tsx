import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Sparkles, Calendar, Clock } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

export default function Schedule() {
  const [selectedMaterialId, setSelectedMaterialId] = useState<number | null>(null);
  const [subject, setSubject] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: materials = [] } = trpc.materials.list.useQuery();
  const { data: schedules = [] } = trpc.schedules.getSchedule.useQuery();
  const generateSchedule = trpc.schedules.generate.useMutation();
  const updateStatus = trpc.schedules.updateStatus.useMutation();

  const handleGenerateSchedule = async () => {
    if (!subject) {
      toast.error("Please enter a subject");
      return;
    }

    setIsGenerating(true);
    try {
      const content = "Sample study material content for schedule generation";
      
      await generateSchedule.mutateAsync({
        subject,
        content,
      });

      toast.success("Study schedule generated successfully!");
      setSubject("");
    } catch (error) {
      toast.error("Failed to generate schedule");
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStatusUpdate = async (scheduleId: number, status: "pending" | "completed" | "skipped") => {
    try {
      await updateStatus.mutateAsync({
        scheduleId,
        status,
      });
      toast.success("Schedule updated!");
    } catch (error) {
      toast.error("Failed to update schedule");
      console.error(error);
    }
  };

  const groupedSchedules = schedules.reduce((acc, schedule) => {
    const date = new Date(schedule.scheduledDate).toLocaleDateString();
    if (!acc[date]) acc[date] = [];
    acc[date].push(schedule);
    return acc;
  }, {} as Record<string, typeof schedules>);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Study Schedule</h1>
          <p className="text-muted-foreground mt-2">Plan your study sessions with AI-generated personalized schedules</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Schedule Generator */}
          <div className="lg:col-span-1">
            <Card className="p-6 space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Generate Schedule</h2>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Biology, Mathematics"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>

              <Button
                onClick={handleGenerateSchedule}
                disabled={!subject || isGenerating}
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
                    Generate 7-Day Plan
                  </>
                )}
              </Button>
            </Card>
          </div>

          {/* Schedule Display */}
          <div className="lg:col-span-2">
            <div className="space-y-4">
              {Object.entries(groupedSchedules).length === 0 ? (
                <Card className="p-12 flex items-center justify-center">
                  <div className="text-center">
                    <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No schedules yet. Generate a schedule to get started!</p>
                  </div>
                </Card>
              ) : (
                Object.entries(groupedSchedules).map(([date, daySchedules]) => (
                  <div key={date}>
                    <h3 className="text-lg font-semibold text-foreground mb-3">{date}</h3>
                    <div className="space-y-2">
                      {daySchedules.map((schedule) => (
                        <Card key={schedule.id} className="p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="font-medium text-foreground">{schedule.subject}</p>
                              <p className="text-sm text-muted-foreground mt-1">{schedule.focusTopic}</p>
                              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {schedule.duration} mins
                                </span>
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  schedule.status === "completed"
                                    ? "bg-green-100 text-green-700"
                                    : schedule.status === "skipped"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-yellow-100 text-yellow-700"
                                }`}>
                                  {schedule.status.charAt(0).toUpperCase() + schedule.status.slice(1)}
                                </span>
                              </div>
                            </div>
                            <div className="flex gap-2 ml-4">
                              {schedule.status !== "completed" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleStatusUpdate(schedule.id, "completed")}
                                >
                                  Complete
                                </Button>
                              )}
                              {schedule.status !== "skipped" && schedule.status !== "completed" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleStatusUpdate(schedule.id, "skipped")}
                                >
                                  Skip
                                </Button>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
