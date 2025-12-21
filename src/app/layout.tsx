import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { GoogleMapsProvider } from "@/components/GoogleMapsProvider";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "HepFax",
  description: "Find imaging facilities",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      {/* Make body fill the screen and stack header over content */}
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col`}
      >
        <header className="h-14 shrink-0 flex items-center px-4 border-b border-gray-100 bg-white">
          <a href="/" className="font-semibold text-blue-600 hover:text-blue-800">HepFax</a>
        </header>

        {/* Content fills the remaining height */}
        <main className="flex-1 overflow-auto">
          <GoogleMapsProvider>
            {children}
          </GoogleMapsProvider>
        </main>
      </body>
    </html>
  );
}
