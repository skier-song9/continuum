import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Continuum — How your thinking evolves",
  description: "A personal workspace for the evolution of your thoughts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
