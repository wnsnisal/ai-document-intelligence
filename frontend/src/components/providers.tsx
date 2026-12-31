"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApiError } from "@/lib/api/interceptors";

/** Trying again does not help when the request itself is wrong (4xx). */
function retryOnce(failures: number, error: Error): boolean {
  const isClientError =
    error instanceof ApiError && error.status !== undefined && error.status < 500;
  return !isClientError && failures < 1;
}

export function Providers({ children }: { children: ReactNode }) {
  // useState keeps one client for the life of the page.
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: retryOnce } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider>{children}</SidebarProvider>
      </TooltipProvider>
      {/* The app has no dark mode yet, so do not follow the system theme. */}
      <Toaster theme="light" />
    </QueryClientProvider>
  );
}
