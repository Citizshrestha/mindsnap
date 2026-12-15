import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { resetPassword } from "../../../api/auth";
import { AuthPage, AuthField, Submit } from "../../auth/AuthPage";
import axios from "axios";

type FormData = {
  newPassword: string;
  confirmPassword: string;
};

const ResetPasswordForm = () => {
  const [formData, setFormData] = useState<FormData>({
    newPassword: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isResetSuccessful, setIsResetSuccessful] = useState(false);
  const navigate = useNavigate();
  const userId = localStorage.getItem("userId") || "";

   useEffect(() => {

      // Only check session if reset hasn't been successful yet
      if (!isResetSuccessful) {
        const resetEmail = localStorage.getItem("resetEmail");
        if (!userId || !resetEmail) {
          toast.error("Invalid session. Please request a new OTP.");
          navigate("/forgot-password");
        }
      }

    }, [userId, navigate, isResetSuccessful]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (!formData.newPassword || !formData.confirmPassword) {
        throw new Error("Please fill in all fields");
      }
      if (formData.newPassword !== formData.confirmPassword) {
        throw new Error("Passwords do not match");
      }
      if (!userId) {
        throw new Error("User ID not found. Please try again.");
      }

      const response = await resetPassword(userId, formData.newPassword);

      // Mark reset as successful to prevent session check
      setIsResetSuccessful(true);

      // Clean up session data
      localStorage.removeItem("resetEmail");
      localStorage.removeItem("userId");

      toast.success(response.message);

      // Navigate to login after a short delay to ensure toast is shown
      setTimeout(() => {
        navigate("/login");
      }, 1000);
    } catch (err: unknown) {
      let errorMessage = "An unexpected error occurred. Please try again.";

      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          errorMessage = "Session expired. Please request a new OTP.";
          navigate("/forgot-password"); // Redirect to request new OTP
        } else {
          errorMessage = err.response?.data?.message || "Failed to reset password.";
        }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      } else {
        errorMessage = "Network Error: Unable to reach the server. Please check your connection.";
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPage title="New" accent="password" description="Choose a new password for your MindSnap account.">
      <form onSubmit={handleSubmit} aria-busy={isLoading}>
        <AuthField name="newPassword" type="password" label="New password" autoComplete="new-password"
          placeholder="At least 6 characters" minLength={6} value={formData.newPassword} onChange={handleChange} />
        <AuthField name="confirmPassword" type="password" label="Confirm password" autoComplete="new-password"
          placeholder="Repeat your password" value={formData.confirmPassword} onChange={handleChange} />
        <Submit error={error} busy={isLoading || isResetSuccessful}>
          {isLoading ? "Resetting password…" : "Reset password"}
        </Submit>
      </form>
      <p className="auth-switch"><Link to="/login">Back to login</Link></p>
    </AuthPage>
  );
};

export default ResetPasswordForm;
