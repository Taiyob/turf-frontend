import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
// import './globals.css';
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TurfZone — Turf & Sports Court Booking Platform",
  description:
    "Discover and book football turfs, cricket arenas, badminton, tennis, and basketball courts with real-time slot locking and secure Stripe payments.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.className} flex min-h-screen flex-col antialiased`}
      >
        <AuthProvider>
          <Toaster position="top-right" richColors closeButton />
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
