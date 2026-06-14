export type AuthProvider = "password" | "google" | "apple" | "mock";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  provider: AuthProvider;
}
