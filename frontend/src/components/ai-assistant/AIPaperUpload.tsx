
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  UploadCloud,
  FileText,
  File,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

interface AIPaperUploadProps {
  onFileSelect?: (file: File | null) => void;
}

function AIPaperUpload({ onFileSelect }: AIPaperUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const validateFile = (file: File) => {
    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    const allowedExtensions = [".pdf", ".docx"];
    const extension = file.name.toLowerCase().slice(file.name.lastIndexOf("."));

    if (
      !allowedTypes.includes(file.type) &&
      !allowedExtensions.includes(extension)
    ) {
      toast.error("Please upload a PDF or DOCX file.");
      return false;
    }

    if (file.size > 20 * 1024 * 1024) {
      toast.error("File size must be less than 20 MB.");
      return false;
    }

    return true;
  };

  const handleFile = (file?: File) => {
    if (!file || !validateFile(file)) return;

    setSelectedFile(file);
    onFileSelect?.(file);
    toast.success("Research paper selected successfully!");
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files[0]);
  };

  const removeFile = () => {
    setSelectedFile(null);
    onFileSelect?.(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatFileSize = (size: number) => {
    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[#151621] p-5">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Research paper
          </h3>
          <p className="mt-1 text-xs text-gray-500">
            Upload a document to prepare it for analysis.
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
          <FileText size={18} />
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />

      {!selectedFile ? (
        <motion.div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          animate={{
            borderColor: isDragging ? "rgba(167,139,250,0.8)" : "rgba(255,255,255,0.12)",
            backgroundColor: isDragging ? "rgba(139,92,246,0.09)" : "rgba(255,255,255,0.015)",
          }}
          className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed px-5 py-7 text-center transition"
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
            <UploadCloud size={27} />
          </div>

          <p className="text-sm font-medium text-white">
            Drag and drop your research paper
          </p>

          <p className="mt-2 text-xs text-gray-500">
            or browse files from your device
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-5 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-500/20 transition hover:brightness-110"
          >
            Browse files
          </button>

          <p className="mt-4 text-[10px] text-gray-600">
            PDF or DOCX · Maximum file size 20 MB
          </p>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
              {selectedFile.name.toLowerCase().endsWith(".pdf") ? (
                <FileText size={21} />
              ) : (
                <File size={21} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-medium text-white">
                  {selectedFile.name}
                </p>
                <CheckCircle2
                  size={15}
                  className="shrink-0 text-emerald-400"
                />
              </div>

              <p className="mt-1 text-xs text-gray-500">
                {formatFileSize(selectedFile.size)}
              </p>

              <p className="mt-2 text-[10px] font-medium text-emerald-400">
                File selected
              </p>
            </div>

            <button
              type="button"
              onClick={removeFile}
              title="Remove selected file"
              className="rounded-lg p-2 text-gray-500 transition hover:bg-red-500/10 hover:text-red-300"
            >
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}

      <div className="mt-4 flex items-start gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] p-3">
        <AlertCircle
          size={14}
          className="mt-0.5 shrink-0 text-gray-500"
        />
        <p className="text-[10px] leading-5 text-gray-500">
          Your selected file is currently held in the browser only. Document
          processing, secure storage, and AI analysis will be enabled after
          backend integration.
        </p>
      </div>
    </section>
  );
}

export default AIPaperUpload;
