import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "OSC — Online Skill Center",
  description: "Learn in-demand skills with live classes, expert instructors, and recognized certification.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main style={{ minHeight: '70vh' }}>{children}</main>
        <Footer />
      </body>
    </html>
  );
}