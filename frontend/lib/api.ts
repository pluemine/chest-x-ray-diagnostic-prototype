export type PredictResponse = {
  predicted_label: "Normal" | "Tuberculosis(TB)";
  predicted_index: 0 | 1;
  probabilities: {
    normal: number;
    tb: number;
  };
  confidence: number;
  model_name: string;
  latency_ms: number;
};

type ErrorPayload = {
  error?: {
    code?: string;
    message?: string;
  };
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

function parseErrorMessage(payload: ErrorPayload | null, fallback: string): string {
  if (payload?.error?.message) {
    return payload.error.message;
  }
  return fallback;
}

export async function predictTB(file: File): Promise<PredictResponse> {
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${API_BASE_URL}/api/v1/predict`, {
    method: "POST",
    body: formData,
  });

  const payload = (await response.json().catch(() => null)) as ErrorPayload | PredictResponse | null;

  if (!response.ok) {
    const defaultMessage = `Inference request failed (${response.status})`;
    const message = parseErrorMessage(payload as ErrorPayload | null, defaultMessage);
    throw new Error(message);
  }

  return payload as PredictResponse;
}
