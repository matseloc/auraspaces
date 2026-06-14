"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { UserProfile } from "@/types/auth";

interface AuthAndPaymentContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isAuthChecking: boolean;
  isPremiumUser: boolean;
  isSubscriptionPromptOpen: boolean;
  checkAuthStatus: () => Promise<boolean>;
  signInWithMockUser: (profile?: Partial<UserProfile>) => Promise<UserProfile>;
  signOut: () => void;
  setPremiumStatus: (isPremium: boolean) => void;
  openSubscriptionPrompt: () => void;
  closeSubscriptionPrompt: () => void;
}

const MOCK_USER: UserProfile = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "designer@auraspaces.local",
  fullName: "AuraSpaces Designer",
  avatarUrl: null,
  provider: "mock",
};

const AuthAndPaymentContext = createContext<AuthAndPaymentContextValue | null>(null);

export function AuthAndPaymentProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(MOCK_USER);
  const [isAuthChecking, setIsAuthChecking] = useState(false);
  const [isPremiumUser, setIsPremiumUser] = useState(false);
  const [isSubscriptionPromptOpen, setIsSubscriptionPromptOpen] = useState(false);

  const checkAuthStatus = useCallback(async () => {
    setIsAuthChecking(true);

    try {
      return Boolean(user);
    } finally {
      setIsAuthChecking(false);
    }
  }, [user]);

  const signInWithMockUser = useCallback(async (profile: Partial<UserProfile> = {}) => {
    const nextUser: UserProfile = {
      ...MOCK_USER,
      ...profile,
      provider: profile.provider ?? "mock",
    };

    setUser(nextUser);
    return nextUser;
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    setIsPremiumUser(false);
  }, []);

  const setPremiumStatus = useCallback((isPremium: boolean) => {
    setIsPremiumUser(isPremium);
  }, []);

  const openSubscriptionPrompt = useCallback(() => {
    setIsSubscriptionPromptOpen(true);
  }, []);

  const closeSubscriptionPrompt = useCallback(() => {
    setIsSubscriptionPromptOpen(false);
  }, []);

  const value = useMemo<AuthAndPaymentContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAuthChecking,
      isPremiumUser,
      isSubscriptionPromptOpen,
      checkAuthStatus,
      signInWithMockUser,
      signOut,
      setPremiumStatus,
      openSubscriptionPrompt,
      closeSubscriptionPrompt,
    }),
    [
      user,
      isAuthChecking,
      isPremiumUser,
      isSubscriptionPromptOpen,
      checkAuthStatus,
      signInWithMockUser,
      signOut,
      setPremiumStatus,
      openSubscriptionPrompt,
      closeSubscriptionPrompt,
    ]
  );

  return (
    <AuthAndPaymentContext.Provider value={value}>
      {children}
      {isSubscriptionPromptOpen ? (
        <SubscriptionInterceptorModal onClose={closeSubscriptionPrompt} />
      ) : null}
    </AuthAndPaymentContext.Provider>
  );
}

export function useAuthAndPayment() {
  const context = useContext(AuthAndPaymentContext);

  if (!context) {
    throw new Error("useAuthAndPayment must be used inside AuthAndPaymentProvider");
  }

  return context;
}

function SubscriptionInterceptorModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 px-4 text-neutral-950 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-interceptor-title"
    >
      <div className="w-full max-w-md rounded-lg border border-white/20 bg-white p-6 shadow-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
          AuraSpaces Pro
        </p>
        <h2
          id="subscription-interceptor-title"
          className="mt-2 text-2xl font-semibold text-neutral-950"
        >
          Unlock shopping and advanced generation
        </h2>
        <p className="mt-3 text-sm leading-6 text-neutral-600">
          Subscribe for $9.99/mo to open retailer links, track matched products,
          and run premium room generation workflows from your design canvas.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            className="rounded-md bg-neutral-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
            onClick={onClose}
          >
            Continue to checkout
          </button>
          <button
            type="button"
            className="rounded-md border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100"
            onClick={onClose}
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
