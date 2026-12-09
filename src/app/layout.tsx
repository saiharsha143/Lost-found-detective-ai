import type { Metadata } from "next";
import { Toaster } from "sonner";
import CommandMenu from "@/components/CommandMenu";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lost & Found Detective — Follow the clues",
  description: "An AI-powered community detective connecting lost items with their owners.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full">
        {children}
        <CommandMenu />
        <Toaster theme="dark" richColors />
      </body>
    </html>
  );
}
