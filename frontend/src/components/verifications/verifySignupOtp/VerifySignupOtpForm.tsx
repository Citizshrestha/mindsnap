import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { verifySignupOtp } from "../../../api/auth";
import axios from "axios";
import { AuthPage, CodeField, Submit } from "../../auth/AuthPage";

type FormData = {
  otp: string;
};

const VerifySignupOtpForm = () => {
  const [formData, setFormData] = useState<FormData>({ otp: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const navigate = useNavigate();
  const userId = localStorage.getItem("signupUserId") || "";
  const email = localStorage.getItem("signupEmail") || "";

  useEffect(() => {
    if (!registrationSuccess && (!userId || !email)) {
      toast.error("Invalid session. Please request a new OTP.");
      navigate("/verify-email");
    }
  }, [userId, email, navigate, registrationSuccess]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ otp: e.target.value });
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (!formData.otp) {
        throw new Error("Please enter the OTP");
      }
      if (!userId) {
        throw new Error("User ID not found. Please request a new OTP.");
      }

      const response = await verifySignupOtp(userId, formData.otp);

      console.log("✅ OTP verification successful:", response);

      // Set success flag to prevent useEffect from redirecting
      setRegistrationSuccess(true);

      toast.success(response.message || "User registration successful! You can now log in. 🎉");

      // Clean up localStorage
      localStorage.removeItem("signupFormData");
      localStorage.removeItem("signupEmail");
      localStorage.removeItem("signupUserId");
      localStorage.removeItem("googleToken");

      console.log("🧹 localStorage cleaned up, navigating to login...");

      // Navigate to login page after a short delay to ensure state is updated
      setTimeout(() => navigate("/login"), 100);
    } catch (err: unknown) {
      let errorMessage = "An unexpected error occurred. Please try again.";
      let shouldNavigateToVerifyEmail = false;

      if (axios.isAxiosError(err)) {
        if (err.response?.data?.message) {
          // Use the backend error message
          errorMessage = err.response.data.message;
        } else if (err.response?.status === 401) {
          errorMessage = "Session expired. Please request a new OTP.";
          shouldNavigateToVerifyEmail = true;
        } else if (err.response?.status === 400) {
          errorMessage = "Invalid OTP. Please try again.";
        } else if (err.response?.status === 404) {
          errorMessage = "Session expired. Please request a new OTP.";
          shouldNavigateToVerifyEmail = true;
        } else if (err.request) {
          errorMessage = "Network Error: Unable to reach the server.";
        }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      console.error("❌ Verify Signup OTP Error:", err);
      console.error("❌ Error details:", {
        message: errorMessage,
        shouldNavigateToVerifyEmail,
        errorType: err instanceof Error ? err.constructor.name : typeof err
      });

      setError(errorMessage);

      // Navigate to verify email if session expired
      if (shouldNavigateToVerifyEmail) {
        console.log("🔄 Navigating to verify email due to session expiry");
        setTimeout(() => navigate("/verify-email"), 2000);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPage signup title="Check your" accent="inbox" description={<>Enter the 6-digit code we sent to <strong>{email}</strong>.</>}>
      <form onSubmit={handleSubmit} aria-busy={isLoading}>
        <CodeField value={formData.otp} onChange={handleChange} />
        <Submit error={error} busy={isLoading || registrationSuccess}>
          {isLoading ? "Verifying…" : "Verify code"}
        </Submit>
      </form>
      <p className="auth-switch"><Link to="/register">Back to sign up</Link></p>
    </AuthPage>
  );
};

export default VerifySignupOtpForm;
