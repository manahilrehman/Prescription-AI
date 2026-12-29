import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { MedicalChatbotWidget } from "@/components/chat/MedicalChatbotWidget";

export const metadata: Metadata = {
  title: "Prescription AI | Doctor's Prescription Digitizer & Assistant",
  description:
    "AI-powered healthcare platform that transforms handwritten medical prescriptions into organized digital medicine information.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-[#080E1B] text-[#F1F5FA]">
        <AppProvider>
          {children}
          <MedicalChatbotWidget />
          <ToastContainer />
        </AppProvider>
      </body>
    </html>
  );
}
