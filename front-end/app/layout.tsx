import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import BookingCopilotWidget from "@/components/ai/BookingCopilotWidget";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NearFix | Book Trusted Home Service Professionals",
  description:
    "Book top-rated local electricians, plumbers, cleaners, and mechanics in minutes.",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('nearfix-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = saved === 'dark' || (saved !== 'light' && prefersDark);
    document.documentElement.classList.toggle('dark', isDark);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${inter.className} bg-[#f8fafc] text-slate-900 dark:bg-[#060913] dark:text-slate-100 antialiased transition-colors duration-300 selection:bg-blue-600 selection:text-white`}
      >
        <ThemeProvider>
          <Toaster position="top-right" reverseOrder={false} />
          <main>{children}</main>
          <BookingCopilotWidget />
        </ThemeProvider>
      </body>
    </html>
  );
}
