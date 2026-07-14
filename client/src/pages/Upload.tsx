import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, Upload as UploadIcon, File, X } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

export default function Upload() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const createMaterial = trpc.materials.create.useMutation();
  const { refetch: refetchMaterials } = trpc.materials.list.useQuery();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        toast.error("File size must be less than 50MB");
        return;
      }
      const validTypes = ["application/pdf", "text/plain", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
      if (!validTypes.includes(file.type)) {
        toast.error("Only PDF, TXT, and DOCX files are supported");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !title || !subject) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsUploading(true);
    try {
      // In a real implementation, you would upload to S3 here
      // For now, we'll use a placeholder URL
      const fileUrl = `https://storage.example.com/${selectedFile.name}`;
      const fileKey = `materials/${Date.now()}-${selectedFile.name}`;
      const fileType = selectedFile.type === "application/pdf" ? "pdf" : selectedFile.type === "text/plain" ? "txt" : "docx";

      await createMaterial.mutateAsync({
        title,
        subject,
        fileUrl,
        fileKey,
        fileType: fileType as "pdf" | "txt" | "docx",
      });

      toast.success("Material uploaded successfully!");
      setSelectedFile(null);
      setTitle("");
      setSubject("");
      refetchMaterials();
    } catch (error) {
      toast.error("Failed to upload material");
      console.error(error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Upload Study Material</h1>
          <p className="text-muted-foreground mt-2">Upload your notes, textbooks, or study materials to get started</p>
        </div>

        <Card className="p-8 border-2 border-dashed border-border hover:border-primary/50 transition-colors">
          <div className="space-y-6">
            {/* File Upload Area */}
            <div className="flex flex-col items-center justify-center py-12">
              {selectedFile ? (
                <div className="flex items-center gap-3 w-full">
                  <File className="w-8 h-8 text-primary" />
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{selectedFile.name}</p>
                    <p className="text-sm text-muted-foreground">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                  <button
                    onClick={() => setSelectedFile(null)}
                    className="p-1 hover:bg-destructive/10 rounded"
                  >
                    <X className="w-5 h-5 text-destructive" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center cursor-pointer w-full">
                  <UploadIcon className="w-12 h-12 text-muted-foreground mb-3" />
                  <p className="text-lg font-medium text-foreground mb-1">Click to upload or drag and drop</p>
                  <p className="text-sm text-muted-foreground">PDF, TXT, or DOCX (max 50MB)</p>
                  <input
                    type="file"
                    onChange={handleFileSelect}
                    accept=".pdf,.txt,.docx"
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Title</label>
                <Input
                  placeholder="e.g., Biology Chapter 5: Cell Structure"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-background"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Subject</label>
                <Input
                  placeholder="e.g., Biology, Mathematics, History"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="bg-background"
                />
              </div>
            </div>

            {/* Upload Button */}
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || !title || !subject || isUploading}
              className="w-full h-11 font-medium"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <UploadIcon className="w-4 h-4 mr-2" />
                  Upload Material
                </>
              )}
            </Button>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
