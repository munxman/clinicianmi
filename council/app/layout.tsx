import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Council",
  description: "A personal advisory council of five perspectives.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="h-full">{children}</body>
    </html>
  );
}
