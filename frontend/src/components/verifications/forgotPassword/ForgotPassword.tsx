import { useState } from "react";
import { AuthPage, AuthField, Submit } from "../../auth/AuthPage";
import { sendResetPasswordOtp } from "../../../api/auth";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";

type FormData = {
  email: string;
};

const ForgotPassword = () => {
  const [formData, setFormData] = useState<FormData>({ email: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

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
        throw new Error("Please enter your email");
      }

      const response = await sendResetPasswordOtp(formData.email);
      localStorage.setItem("resetEmail", formData.email);
      if (response.userId) {
        localStorage.setItem("userId", response.userId); // Ensure userId is set
      }
      toast.success(response.message);
      navigate("/verify-otp");
    } catch (err: unknown) {
      let errorMessage = "An unexpected error occurred. Please try again.";

      if (axios.isAxiosError(err)) {
        if (err.response) {
          errorMessage = err.response.data?.message || "Failed to send OTP. Please try again later.";
          switch (err.response.status) {
            case 400:
              errorMessage = err.response.data?.message || "Invalid email format. Please try again.";
              break;
            case 404:
              errorMessage = "User not found. Please register first.";
              break;
            case 429:
              errorMessage = err.response.data?.message || "Too many OTP requests. Please try again later.";
              break;
            case 500:
              errorMessage = "Failed to send OTP email. Please try again later.";
              break;
            default:
              errorMessage = "Failed to send OTP. Please try again later.";
          }
        } else {
          errorMessage = "Network Error: Unable to reach the server. Please check your connection.";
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
    <AuthPage title="Forgot your" accent="password?" description="Enter your email to get a password reset code.">
      <form onSubmit={handleSubmit} aria-busy={isLoading}>
        <AuthField name="email" label="Email address" type="email" autoComplete="email"
          placeholder="you@example.com" value={formData.email} onChange={handleChange} />
        <Submit error={error} busy={isLoading}>
          {isLoading ? "Sending code…" : "Send code"}
        </Submit>
      </form>
      <p className="auth-switch"><Link to="/login">Back to login</Link></p>
    </AuthPage>
  );
};

export default ForgotPassword;
