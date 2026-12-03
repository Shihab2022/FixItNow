import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FixItNow | Book Trusted Home Service Professionals",
  description:
    "Book top-rated local electricians, plumbers, cleaners, and mechanics in minutes.",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('fixitnow-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = saved === 'dark' || (!saved && prefersDark);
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
        className={`${inter.className} bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased transition-colors duration-200 selection:bg-blue-600 selection:text-white`}
      >
        <ThemeProvider>
          <Toaster position="top-right" reverseOrder={false} />
          <main>{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
