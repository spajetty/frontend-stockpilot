import { api, apiError } from "./client";
import type { CompleteSetupPayload, LoginResponse, User } from "../auth/types";

export const authApi = {
  async login(email: string, password: string): Promise<LoginResponse> {
    try {
      const { data } = await api.post<LoginResponse>("/auth/login", { email, password });
      return data;
    } catch (err) {
      throw apiError(err, "Invalid email or password.");
    }
  },

  // idToken is the credential Google hands the browser; the API verifies it with Google
  async google(idToken: string): Promise<LoginResponse> {
    try {
      const { data } = await api.post<LoginResponse>("/auth/google", { idToken });
      return data;
    } catch (err) {
      throw apiError(err, "Google sign-in failed. Please try again.");
    }
  },

  // The request interceptor adds the saved token, so no argument is needed
  async me(): Promise<User> {
    try {
      const { data } = await api.get<User>("/auth/me");
      return data;
    } catch (err) {
      throw apiError(err, "Session expired. Sign in again.");
    }
  },

  async completeSetup(payload: CompleteSetupPayload): Promise<User> {
    try {
      const { data } = await api.post<User>("/onboarding/complete", payload);
      return data;
    } catch (err) {
      throw apiError(err, "We couldn't finish setting up your account. Please try again.");
    }
  },

    async forgotPassword(email: string): Promise<void> {
    try {
      await api.post("/auth/forgot-password", { email });
    } catch (err) {
      throw apiError(err, "We couldn't send the code. Please try again.");
    }
  },

  async verifyResetOtp(email: string, otp: string): Promise<{ resetToken: string }> {
    try {
      const { data } = await api.post<{ resetToken: string }>("/auth/verify-reset-otp", { email, otp });
      return data;
    } catch (err) {
      throw apiError(err, "Invalid or expired code.");
    }
  },

  async resetPassword(resetToken: string, newPassword: string): Promise<void> {
    try {
      await api.post("/auth/reset-password", { resetToken, newPassword });
    } catch (err) {
      throw apiError(err, "We couldn't reset your password. Please try again.");
    }
  },
};