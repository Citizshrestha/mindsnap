import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { verifyResetPasswordOtp } from "../../../api/auth";
import { AuthPage, CodeField, Submit } from "../../auth/AuthPage";

type FormData = {
  otp: string;
};

const VerifyOtpForm = () => {
  const [formData, setFormData] = useState<FormData>({ otp: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const userId = localStorage.getItem("userId") || "";
  const email = localStorage.getItem("resetEmail") || "";

  useEffect(() => {
    if (!userId || !email) {
      toast.error("Invalid session. Please request a new OTP.");
      navigate("/forgot-password");
    }
  }, [userId, email, navigate]);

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

      const response = await verifyResetPasswordOtp(userId, formData.otp);
      toast.success(response.message || "OTP verified successfully! 🎉");

      // Don't remove resetEmail here - let the reset password form handle cleanup
      // localStorage.removeItem("resetEmail");
      navigate("/reset-password");
    } catch (err: unknown) {
      let errorMessage = "An unexpected error occurred. Please try again.";
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          errorMessage = "Session expired. Please request a new OTP.";
          navigate("/forgot-password"); // Redirect to request new OTP
        } else if (err.response?.status === 400) {
          errorMessage = "Invalid OTP. Please try again.";
        } else if (err.response?.status === 404) {
          errorMessage = "User not found. Please request a new OTP.";
        } else if (err.response) {
          errorMessage = err.response.data?.message || "Failed to verify OTP.";
        } else if (err.request) {
          errorMessage = "Network Error: Unable to reach the server.";
        } else {
          errorMessage = err.message || errorMessage;
        }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPage title="Check your" accent="inbox" description={<>Enter the 6-digit code we sent to <strong>{email}</strong>.</>}>
      <form onSubmit={handleSubmit} aria-busy={isLoading}>
        <CodeField value={formData.otp} onChange={handleChange} />
        <Submit error={error} busy={isLoading}>
          {isLoading ? "Verifying…" : "Verify code"}
        </Submit>
      </form>
      <p className="auth-switch"><Link to="/login">Back to login</Link></p>
    </AuthPage>
  );
};

export default VerifyOtpForm;
