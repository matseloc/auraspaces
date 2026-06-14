"use client";

import type { ReactNode } from "react";

import { AuthAndPaymentProvider } from "@/contexts/AuthAndPaymentContext";

export function Providers({ children }: { children: ReactNode }) {
  return <AuthAndPaymentProvider>{children}</AuthAndPaymentProvider>;
}
