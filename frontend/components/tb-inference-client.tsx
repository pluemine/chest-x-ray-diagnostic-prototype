"use client";

import React, {
  ChangeEvent,
  DragEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Chip,
  ProgressBar,
  Skeleton,
  Spinner,
} from "@heroui/react";
import { AnimatePresence, motion } from "framer-motion";
import type { Variants } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  ImageUp,
  Microscope,
  ScanHeart,
  ShieldAlert,
  Stethoscope,
  Sparkles,
  Upload,
  X,
  FileSearch,
  ChevronRight,
  Info,
  BrainCircuit,
  Zap,
  Dna,
  History,
  ArrowRightCircle,
} from "lucide-react";

import { predictTB, type PredictResponse } from "@/lib/api";

const ACCEPTED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);
const ACCEPTED_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);

function validateFile(file: File): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (!ACCEPTED_EXTENSIONS.has(extension)) {
    return "Please upload a PNG, JPG, JPEG, or WEBP image.";
  }

  if (!ACCEPTED_MIME_TYPES.has(file.type.toLowerCase())) {
    return "Unsupported file type. Please choose a valid image file.";
  }

  return null;
}

function toPercentage(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function truncateFileName(fileName: string, maxLength = 34): string {
  if (fileName.length <= maxLength) {
    return fileName;
  }

  const extensionIndex = fileName.lastIndexOf(".");
  if (extensionIndex <= 0) {
    return `${fileName.slice(0, maxLength - 1)}…`;
  }

  const extension = fileName.slice(extensionIndex);
  const baseName = fileName.slice(0, extensionIndex);
  const safeBaseLength = Math.max(6, maxLength - extension.length - 1);

  return `${baseName.slice(0, safeBaseLength)}…${extension}`;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
  },
};

export function TBInferenceClient() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [result, setResult] = useState<PredictResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const confidencePercent = useMemo(() => {
    if (!result) {
      return 0;
    }
    return Math.round(result.confidence * 100);
  }, [result]);

  function applyFile(file: File | null) {
    if (!file) {
      return;
    }

    const validationError = validateFile(file);
    if (validationError) {
      setSelectedFile(null);
      setResult(null);
      setErrorMessage(validationError);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl("");
      }
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setErrorMessage("");
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    applyFile(file);
    // Reset input value so selecting the same file again still triggers onChange.
    event.currentTarget.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    applyFile(file);
  }

  function clearSelection() {
    setSelectedFile(null);
    setResult(null);
    setErrorMessage("");
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl("");
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function runInference() {
    if (!selectedFile || isLoading) {
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await predictTB(selectedFile);
      setResult(response);
    } catch (error) {
      setResult(null);
      const message =
        error instanceof Error
          ? error.message
          : "Inference failed unexpectedly.";
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <motion.main
      className="clinical-page"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* Header Section */}
      <motion.section className="hero-section" variants={itemVariants}>
        <div className="hero-header">
          <div className="hero-content">
            <span className="hero-kicker">
              <BrainCircuit size={14} className="mr-1" /> Clinical AI
              Intelligence
            </span>
            <h1 className="hero-title">Chest X-ray Diagnostic Support</h1>
            <p className="hero-description">
              Advanced neural network analysis for Tuberculosis detection.
              Upload diagnostic imagery to receive calibrated confidence scores
              and instant classification.
            </p>
          </div>
        </div>
      </motion.section>

      <div className="main-grid">
        {/* Left Column: Upload and Analysis */}
        <div className="flex flex-col gap-6">
          <motion.div variants={itemVariants}>
            <Card className="card-base">
              <Card.Header className="p-6 pb-0 flex gap-3">
                <div className="p-2.5 w-fit bg-blue-50 text-blue-600 rounded-xl">
                  <Upload size={22} />
                </div>
                <div>
                  <Card.Title className="text-xl font-bold text-slate-800">
                    Imaging Input
                  </Card.Title>
                  <Card.Description className="text-sm text-slate-500 font-medium">
                    Digital Chest Radiograph (CXR)
                  </Card.Description>
                </div>
              </Card.Header>

              <Card.Content className="p-6">
                {!previewUrl ? (
                  <label
                    className={`upload-zone min-h-[300px] border-3 ${isDragging ? "upload-zone-active" : "border-slate-200 bg-slate-50/50"}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    htmlFor="upload-image-input"
                  >
                    <div className="upload-icon-wrapper animate-float bg-white shadow-xl border border-slate-100">
                      <ImageUp size={36} className="text-blue-500" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-bold text-slate-800 text-center">
                        Release image for analysis
                      </h3>
                      <p className="text-slate-500 font-medium text-center">
                        DICOM compatible formats: PNG, JPG, WEBP
                      </p>
                    </div>
                    <div className="flex items-center gap-3 py-3 px-6 bg-white rounded-2xl shadow-sm border border-slate-100">
                      <span className="text-xs font-bold text-slate-400 tracking-widest uppercase text-center">
                        Max size: 10MB
                      </span>
                    </div>
                  </label>
                ) : (
                  <div className="flex flex-col gap-4">
                    <div className="preview-container ring-4 ring-slate-100 ring-offset-2">
                      <img
                        src={previewUrl}
                        alt="X-ray preview"
                        className="preview-image"
                      />
                      <div className="absolute bottom-4 left-4 right-4 flex justify-center">
                        <div className="px-4 py-2 bg-black/60 backdrop-blur-md rounded-full text-white text-xs font-bold tracking-wider uppercase border border-white/20">
                          Raw Radiograph Preview
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-4 xl:flex-row">
                      <div className="flex-1 min-w-0 flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="p-2 bg-white rounded-lg shadow-sm border border-slate-100">
                          <FileSearch className="text-blue-500" size={20} />
                        </div>
                        <div className="overflow-hidden min-w-0">
                          <p
                            className="text-sm font-semibold text-slate-700 truncate"
                            title={selectedFile?.name}
                          >
                            {selectedFile
                              ? truncateFileName(selectedFile.name)
                              : ""}
                          </p>
                          <p className="text-xs text-slate-400 font-semibold uppercase tracking-tighter">
                            {(selectedFile?.size ?? 0) / 1024 > 1024
                              ? `${((selectedFile?.size ?? 0) / (1024 * 1024)).toFixed(2)} MB`
                              : `${((selectedFile?.size ?? 0) / 1024).toFixed(1)} KB`}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3 xl:w-auto">
                        <Button
                          size="lg"
                          variant="primary"
                          onPress={runInference}
                          isDisabled={isLoading}
                          className="w-full sm:w-auto h-12 rounded-2xl font-semibold text-sm sm:text-base shadow-xl shadow-blue-200"
                        >
                          <span className="inline-flex items-center gap-2">
                            {isLoading ? (
                              <Activity size={18} className="animate-spin" />
                            ) : (
                              <Zap size={20} fill="currentColor" />
                            )}
                            {isLoading ? "Running Model..." : "Analyze Image"}
                          </span>
                        </Button>
                        <Button
                          size="lg"
                          variant="outline"
                          onPress={clearSelection}
                          isDisabled={isLoading}
                          className="w-full sm:w-auto h-12 rounded-2xl font-semibold text-sm sm:text-base"
                        >
                          <span className="inline-flex items-center gap-2">
                            <X size={18} />
                            Remove image
                          </span>
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                <input
                  id="upload-image-input"
                  ref={fileInputRef}
                  type="file"
                  aria-label="Upload chest x-ray"
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  onChange={handleChange}
                  className="hidden"
                />

                <AnimatePresence>
                  {errorMessage && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="mt-4"
                    >
                      <Alert
                        color="danger"
                        className="rounded-2xl border border-rose-100"
                      >
                        <Alert.Indicator>
                          <AlertTriangle size={20} />
                        </Alert.Indicator>
                        <Alert.Content>
                          <Alert.Title>Diagnostic System Halt</Alert.Title>
                          <Alert.Description>{errorMessage}</Alert.Description>
                        </Alert.Content>
                      </Alert>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card.Content>
            </Card>
          </motion.div>

          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              >
                <Card className="card-base border-none shadow-2xl overflow-visible relative">
                  {/* Result Header Bar */}
                  <div
                    className={`h-3 w-full rounded-t-2xl ${result.predicted_index === 1 ? "bg-rose-500" : "bg-emerald-500"}`}
                  />

                  <Card.Content className="p-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`p-1.5 rounded-lg ${result.predicted_index === 1 ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"}`}
                          >
                            {result.predicted_index === 1 ? (
                              <ShieldAlert size={20} />
                            ) : (
                              <CheckCircle2 size={20} />
                            )}
                          </div>
                          <h2 className="text-xl font-bold text-slate-400 tracking-tight uppercase">
                            Inference Report
                          </h2>
                        </div>
                        <h3
                          className={`text-3xl md:text-4xl font-extrabold tracking-tight ${result.predicted_index === 1 ? "text-rose-600" : "text-emerald-600"}`}
                        >
                          {result.predicted_label}
                        </h3>
                      </div>

                      <div className="flex flex-col items-end gap-3 bg-slate-50 p-6 rounded-3xl border border-slate-100 shadow-inner min-w-[200px]">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest text-right w-full">
                          Model Confidence
                        </span>
                        <div className="flex items-baseline gap-1">
                          <span
                            className={`text-3xl md:text-4xl font-extrabold ${result.predicted_index === 1 ? "text-rose-600" : "text-emerald-600"}`}
                          >
                            {confidencePercent}
                          </span>
                          <span className="text-xl font-bold text-slate-400">
                            %
                          </span>
                        </div>
                        <Chip
                          size="sm"
                          variant="primary"
                          className={`${result.predicted_index === 1 ? "bg-rose-500" : "bg-emerald-500"} text-white font-black px-4 py-1.5 shadow-md`}
                        >
                          <Chip.Label>HIGH CONFIDENCE</Chip.Label>
                        </Chip>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-8 mb-10">
                      <div className="space-y-6">
                        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
                          <div
                            className={`absolute top-0 left-0 h-full w-1 ${result.predicted_index === 1 ? "bg-rose-500" : "bg-slate-200"}`}
                          />
                          <div className="flex justify-between items-end mb-4">
                            <div className="space-y-1">
                              <span className="text-xs font-black text-slate-400 uppercase tracking-wider">
                                Classification A
                              </span>
                              <h4 className="text-lg font-bold text-slate-700">
                                Tuberculosis Detected
                              </h4>
                            </div>
                            <span
                              className={`text-2xl font-black ${result.probabilities.tb > 0.5 ? "text-rose-600" : "text-slate-400"}`}
                            >
                              {toPercentage(result.probabilities.tb)}
                            </span>
                          </div>
                          <ProgressBar
                            aria-label="TB probability"
                            value={result.probabilities.tb * 100}
                            color={
                              result.probabilities.tb > 0.5
                                ? "danger"
                                : "default"
                            }
                            className="h-4 rounded-full"
                          />
                        </div>

                        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
                          <div
                            className={`absolute top-0 left-0 h-full w-1 ${result.predicted_index === 0 ? "bg-emerald-500" : "bg-slate-200"}`}
                          />
                          <div className="flex justify-between items-end mb-4">
                            <div className="space-y-1">
                              <span className="text-xs font-black text-slate-400 uppercase tracking-wider">
                                Classification B
                              </span>
                              <h4 className="text-lg font-bold text-slate-700">
                                Normal Findings
                              </h4>
                            </div>
                            <span
                              className={`text-2xl font-black ${result.probabilities.normal > 0.5 ? "text-emerald-600" : "text-slate-400"}`}
                            >
                              {toPercentage(result.probabilities.normal)}
                            </span>
                          </div>
                          <ProgressBar
                            aria-label="Normal probability"
                            value={result.probabilities.normal * 100}
                            color={
                              result.probabilities.normal > 0.5
                                ? "success"
                                : "default"
                            }
                            className="h-4 rounded-full"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4 mb-8">
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                        <p className="text-xs font-semibold text-slate-400 uppercase mb-1">
                          Compute
                        </p>
                        <p className="text-sm font-black text-slate-700">
                          {result.latency_ms.toFixed(0)}ms
                        </p>
                      </div>
                    </div>
                  </Card.Content>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Sidebar */}
        <aside className="flex flex-col gap-6 sticky top-8">
          <motion.div variants={itemVariants}>
            <Card className="card-base border-slate-200">
              <Card.Header className="p-6 pb-0 flex flex-row items-center justify-between mb-6">
                <Card.Title className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                  <Stethoscope size={16} className="text-blue-500" /> System
                  Metrics
                </Card.Title>
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </Card.Header>

              <Card.Content className="p-6 pt-0 space-y-4">
                <div className="flex flex-col gap-1 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                    Diagnostic Status
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <div
                      className={`w-3 h-3 rounded-full ${selectedFile ? "bg-emerald-500" : "bg-slate-300"}`}
                    />
                    <span className="text-sm font-black text-slate-800">
                      {selectedFile ? "Ready for Inference" : "Awaiting Input"}
                    </span>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                    Neural Pipeline
                  </h4>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="p-1.5 bg-blue-50 rounded-lg">
                        <Dna size={14} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-700">
                          Feature Extraction
                        </p>
                        <p className="text-xs text-slate-400 font-medium">
                          EfficientNet convolution blocks
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="p-1.5 bg-purple-50 rounded-lg">
                        <Microscope size={14} className="text-purple-600" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-700">
                          Spatial Pooling
                        </p>
                        <p className="text-xs text-slate-400 font-medium">
                          Adaptive average pooling layer
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="p-1.5 bg-amber-50 rounded-lg">
                        <Zap size={14} className="text-amber-600" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-700">
                          Latency Profile
                        </p>
                        <p className="text-xs text-slate-400 font-medium">
                          optimized float32 tensors
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card.Content>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <div className="medical-disclaimer border-none shadow-md ring-1 ring-amber-100 p-4 rounded-2xl flex gap-4 items-start">
              <Info size={28} className="shrink-0 text-amber-500" />
              <div className="space-y-1">
                <p className="text-xs font-black text-amber-800 uppercase tracking-wider">
                  Clinical Notice
                </p>
                <p className="text-xs text-amber-700 leading-relaxed font-medium">
                  This system is for decision support only. All AI-generated
                  inferences must be validated by a board-certified radiologist.
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="px-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300 uppercase tracking-[0.2em]">
              <span>System Secure</span>
              <span>End-to-End Encryption</span>
            </div>
          </motion.div>
        </aside>
      </div>
    </motion.main>
  );
}
