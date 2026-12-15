import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { sendSignupOtp } from "../../../api/auth";
import { AuthPage, AuthField, Submit } from "../../auth/AuthPage";
import axios from "axios";

type FormData = {
  email: string;
};

const VerifyEmailForm = () => {
  const [formData, setFormData] = useState<FormData>({ email: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Prefill email from localStorage if available
    const storedFormData = localStorage.getItem("signupFormData");
    if (storedFormData) {
      const { email } = JSON.parse(storedFormData);
      setFormData({ email });
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ email: e.target.value });
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (!formData.email) {
        throw new Error("Please enter an email address");
      }

      // Get signup form data from localStorage
      const storedFormData = localStorage.getItem("signupFormData");
      if (!storedFormData) {
        throw new Error("Signup form data not found. Please start registration again.");
      }

      const signupFormData = JSON.parse(storedFormData);
      const response = await sendSignupOtp(formData.email, signupFormData);

      localStorage.setItem("signupEmail", formData.email);
      if (response.userId) {
        localStorage.setItem("signupUserId", response.userId);
      }
      toast.success(response.message || "OTP sent to your email!");
      navigate("/verify-signup-otp");
    } catch (err: unknown) {
      let errorMessage = "An unexpected error occurred. Please try again.";
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 400) {
          errorMessage = err.response.data.message || "Invalid email address.";
        } else if (err.response?.status === 429) {
          errorMessage = "Too many OTP requests. Please wait and try again.";
        } else if (err.response?.status === 404) {
          errorMessage = "API endpoint not found. Please check server configuration.";
        } else if (err.response) {
          errorMessage = err.response.data.message || "Failed to send OTP.";
        } else if (err.request) {
          errorMessage = "Network Error: Unable to reach the server.";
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
    <AuthPage signup title="Verify your" accent="email" description="Confirm your email to get a verification code.">
      <form onSubmit={handleSubmit} aria-busy={isLoading}>
        <AuthField name="email" label="Email address" type="email" autoComplete="email"
          placeholder="you@example.com" value={formData.email} onChange={handleChange} />
        <Submit error={error} busy={isLoading}>
          {isLoading ? "Sending code…" : "Send code"}
        </Submit>
      </form>
      <p className="auth-switch"><Link to="/register">Back to sign up</Link></p>
    </AuthPage>
  );
};

export default VerifyEmailForm;
