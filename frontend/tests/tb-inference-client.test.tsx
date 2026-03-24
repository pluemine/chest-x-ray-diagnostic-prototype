import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import { Providers } from "@/app/providers";
import { TBInferenceClient } from "@/components/tb-inference-client";
import { predictTB } from "@/lib/api";

vi.mock("@/lib/api", () => ({
  predictTB: vi.fn(),
}));

const mockedPredictTB = vi.mocked(predictTB);

function renderWithProvider() {
  return render(
    <Providers>
      <TBInferenceClient />
    </Providers>,
  );
}

describe("TBInferenceClient", () => {
  beforeAll(() => {
    Object.defineProperty(global.URL, "createObjectURL", {
      writable: true,
      value: vi.fn(() => "blob:preview"),
    });
    Object.defineProperty(global.URL, "revokeObjectURL", {
      writable: true,
      value: vi.fn(),
    });
  });

  beforeEach(() => {
    mockedPredictTB.mockReset();
  });

  test("initial state shows upload CTA and no run button", () => {
    renderWithProvider();

    expect(screen.getByText(/release image for analysis/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /analyze image/i }),
    ).not.toBeInTheDocument();
  });

  test("renders safely without provider-related crashes", () => {
    expect(() => renderWithProvider()).not.toThrow();
    expect(
      screen.getByRole("heading", { name: /chest x-ray diagnostic support/i }),
    ).toBeInTheDocument();
  });

  test("uploads an image and renders inference result", async () => {
    mockedPredictTB.mockResolvedValue({
      predicted_label: "Tuberculosis(TB)",
      predicted_index: 1,
      probabilities: { normal: 0.13, tb: 0.87 },
      confidence: 0.87,
      model_name: "full_model_EfficientNet-B1.pt",
      latency_ms: 37.2,
    });

    renderWithProvider();

    const input = screen.getByLabelText(/upload chest x-ray/i);
    const file = new File(["test-image"], "xray.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });

    const button = screen.getByRole("button", { name: /analyze image/i });
    expect(button).toBeEnabled();

    fireEvent.click(button);

    await waitFor(() => expect(mockedPredictTB).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/tuberculosis\(tb\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/tb probability/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/normal probability/i)).toBeInTheDocument();
  });

  test("shows loading state while inference is running", async () => {
    let resolveInference:
      | ((value: {
          predicted_label: "Normal" | "Tuberculosis(TB)";
          predicted_index: 0 | 1;
          probabilities: { normal: number; tb: number };
          confidence: number;
          model_name: string;
          latency_ms: number;
        }) => void)
      | null = null;

    mockedPredictTB.mockReturnValue(
      new Promise((resolve) => {
        resolveInference = resolve;
      }),
    );

    renderWithProvider();

    const input = screen.getByLabelText(/upload chest x-ray/i);
    const file = new File(["test-image"], "xray.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });

    fireEvent.click(screen.getByRole("button", { name: /analyze image/i }));
    expect(
      await screen.findByRole("button", { name: /running model/i }),
    ).toBeInTheDocument();

    resolveInference?.({
      predicted_label: "Normal",
      predicted_index: 0,
      probabilities: { normal: 0.91, tb: 0.09 },
      confidence: 0.91,
      model_name: "full_model_EfficientNet-B1.pt",
      latency_ms: 30.4,
    });

    await waitFor(() => {
      expect(screen.getByLabelText(/normal probability/i)).toBeInTheDocument();
    });
  });

  test("shows backend error message when inference fails", async () => {
    mockedPredictTB.mockRejectedValue(new Error("Backend is unavailable"));

    renderWithProvider();

    const input = screen.getByLabelText(/upload chest x-ray/i);
    const file = new File(["test-image"], "xray.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [file] } });

    fireEvent.click(screen.getByRole("button", { name: /analyze image/i }));

    expect(await screen.findByText("Diagnostic System Halt")).toBeInTheDocument();
    expect(await screen.findByText("Backend is unavailable")).toBeInTheDocument();
  });

  test("can remove selected image to upload a new one", () => {
    renderWithProvider();

    const input = screen.getByLabelText(/upload chest x-ray/i);
    const file = new File(["test-image"], "xray.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });

    expect(screen.getByText("xray.png")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /remove image/i }));

    expect(screen.queryByText("xray.png")).not.toBeInTheDocument();
    expect(screen.getByText(/release image for analysis/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /analyze image/i }),
    ).not.toBeInTheDocument();
  });
});
