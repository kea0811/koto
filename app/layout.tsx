import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import LayoutWrapper from "@/components/layout/LayoutWrapper";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { themeInitScript } from "@/lib/theme-init";
import { themeModeInitScript } from "@/lib/theme-mode-init";
import { ToastContainer } from "@/components/ui/Toast";
import { ClientProviders } from "@/components/providers/ClientProviders";

const inter = Inter({ 
  subsets: ["latin"],
  variable: "--font-inter"
});

export const metadata: Metadata = {
  title: "Koto - Translation Management System",
  description: "Professional translation management platform with collaborative workflows",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeModeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body 
        className={`${inter.variable} font-sans antialiased bg-theme-background text-theme-foreground`}
        suppressHydrationWarning
      >
        <ErrorBoundary>
          <ClientProviders>
            <LayoutWrapper>
              {children}
            </LayoutWrapper>
            <ToastContainer />
          </ClientProviders>
        </ErrorBoundary>
      </body>
    </html>
  );
}
