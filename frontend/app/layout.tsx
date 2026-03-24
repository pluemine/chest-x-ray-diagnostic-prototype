import type { Metadata } from "next";

import { Providers } from "./providers";
import "@heroui/react/styles";
import "./globals.css";

export const metadata: Metadata = {
  title: "TB X-ray Inference",
  description: "Upload chest X-ray images and run local TB detection inference",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
