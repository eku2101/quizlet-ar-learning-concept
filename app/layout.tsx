import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quizlet Reimagined — Study Buddy & AR Glasses",
  description: "A student concept for guided practice, learning together, a thoughtful AI mentor, and optional AR glasses.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
