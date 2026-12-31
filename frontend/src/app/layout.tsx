import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { AppSidebar } from "@/components/app-sidebar";
import { Providers } from "@/components/providers";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";

import "./globals.css";

const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Document Intelligence",
  description: "Ask questions about your PDF documents",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} antialiased`}>
      <body>
        <Providers>
          <AppSidebar />
          {/* Fixed height: long chats scroll inside, so the input stays visible. */}
          <SidebarInset className="h-svh min-w-0">
            <header className="p-2">
              <SidebarTrigger />
            </header>
            <div className="flex min-h-0 flex-1 flex-col">{children}</div>
          </SidebarInset>
        </Providers>
      </body>
    </html>
  );
}
