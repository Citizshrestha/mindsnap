import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { checkUserExists, register } from "../../api/auth";
import { AuthPage, AuthField, GoogleOption, Submit } from "../auth/AuthPage";
import { jwtDecode } from "jwt-decode";
import axios from "axios";

type FormData = {
  fullName: string;
  username: string;
  email: string;
  password: string;
};

type GoogleJwtPayload = {
  email?: string;
  name?: string;
  picture?: string;
  sub?: string;
};

import GoogleConfirmModal from "./GoogleConfirmModal";

// Helper function to generate initials from full name
const generateInitials = (fullName: string): string => {
  const names = fullName.trim().split(' ').filter(name => name.length > 0);
  if (names.length === 0) return 'U'; // Default to 'U' for User
  if (names.length === 1) return names[0].charAt(0).toUpperCase();
  // Take first letter of first name and first letter of last name
  return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
};

const RegisterForm = () => {
  const [formData, setFormData] = useState<FormData>({
    fullName: "",
    username: "",
    email: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleUser, setGoogleUser] = useState<GoogleJwtPayload | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const navigate = useNavigate();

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
    if (isLoading) return;
    setIsLoading(true);
    setError(null);

    try {
      if (
        !formData.fullName ||
        !formData.username ||
        !formData.email ||
        !formData.password
      ) {
        throw new Error("Please fill in all fields");
      }

      if (formData.password.length < 6) {
        throw new Error("Password must be at least 6 characters long");
      }

      const existsResponse = await checkUserExists(formData.email);
      if (!existsResponse.success) {
        throw new Error(existsResponse.message || "Failed to verify email");
      }
      if (existsResponse.exists) {
        throw new Error("This email is already registered. Please log in.");
      }

      // Store form data in localStorage for use in CompleteSignupForm
      localStorage.setItem("signupFormData", JSON.stringify(formData));
      toast.info("Please verify your email to continue.");
      navigate("/verify-email");
    } catch (err: unknown) {
      let errorMessage = "An unexpected error occurred. Please try again.";
      if (axios.isAxiosError(err)) {
        if (err.response) {
          errorMessage =
            err.response.data?.message ||
            "Failed to proceed. Please try again later.";
        } else if (err.request) {
          errorMessage =
            "Network Error: Unable to reach the server. Please check your connection.";
        }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: import('@react-oauth/google').CredentialResponse) => {
    if (credentialResponse.credential) {
      try {
        const decoded = jwtDecode<GoogleJwtPayload>(credentialResponse.credential);
        if (!decoded.email) {
          throw new Error("Google Sign Up failed: Email not provided");
        }
        setGoogleUser(decoded);
        setGoogleToken(credentialResponse.credential);
        setGoogleModalOpen(true);
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to process Google Sign Up. Please try again.";
        setError(errorMessage);
      }
    }
  };

  // Handler for confirming Google account registration
  const handleGoogleConfirm = async () => {
    if (!googleUser || !googleUser.email || !googleToken) return;
    setIsLoading(true);
    setGoogleModalOpen(false);
    try {
      const existsResponse = await checkUserExists(googleUser.email);
      if (!existsResponse.success) {
        throw new Error(existsResponse.message || "Failed to check user existence");
      }
      if (existsResponse.exists) {
        toast.info("This Google account is already registered. Please log in.");
        navigate("/login");
        return;
      }
      
      // Actually register the user in the database
      const userData = {
        fullname: googleUser.name || "Google User",
        username: googleUser.email?.split('@')[0] || `user_${Date.now()}`,
        email: googleUser.email,
        password: "google-signup", // This will be converted to a secure password by the backend
      };
      
      // Determine profile picture: use Google picture or generate initials
      let profilePicture = googleUser.picture || null;
      if (!profilePicture) {
        // Generate initials if no Google profile picture
        const initials = generateInitials(userData.fullname);
        // You can create a placeholder URL or just store the initials
        // For now, we'll store the initials as a data URL or special format
        profilePicture = `initials:${initials}`;
      }
      
      const registerResponse = await register(
        "", // userId - not needed for new registration
        userData.email,
        userData.fullname,
        userData.username,
        userData.password,
        undefined, // gender
        undefined, // dob
        profilePicture
      );
      
      if (!registerResponse.success) {
        throw new Error(registerResponse.message || "Failed to register user");
      }
      
      // Store Google token for potential future use
      localStorage.setItem("googleToken", googleToken);
      toast.success("Google account registered successfully! Please log in.");
      navigate("/login"); // Go to login page
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Failed to process Google Sign Up. Please try again.";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
      setGoogleUser(null);
      setGoogleToken(null);
    }
  };

  // Handler for closing Google modal
  const handleGoogleModalClose = () => {
    setGoogleModalOpen(false);
    setGoogleUser(null);
    setGoogleToken(null);
    toast.info("Google sign-up cancelled by user.");
  };

  const handleGoogleError = () => {
    const errorMessage = "Google Sign Up failed. Please try again.";
    setError(errorMessage);
  };

  return (
    <AuthPage signup title="Join" accent="MindSnap" description="Create an account to share your first story.">
      <GoogleConfirmModal
        open={googleModalOpen}
        onClose={handleGoogleModalClose}
        onConfirm={handleGoogleConfirm}
        name={googleUser?.name || ""}
        email={googleUser?.email || ""}
        picture={googleUser?.picture}
      />
      <form onSubmit={handleSubmit} aria-busy={isLoading}>
        <div className="auth-names">
          <AuthField name="fullName" label="Full name" placeholder="Your name" autoComplete="name"
            pattern=".*\S.*" title="Enter your full name" value={formData.fullName} onChange={handleChange} />
          <AuthField name="username" label="Username" placeholder="Username" autoComplete="username"
            autoCapitalize="none" spellCheck={false} pattern=".*\S.*" title="Enter a username"
            value={formData.username} onChange={handleChange} />
        </div>
        <AuthField name="email" label="Email address" type="email" autoComplete="email"
          placeholder="you@example.com" value={formData.email} onChange={handleChange} />
        <AuthField name="password" label="Password" type="password" autoComplete="new-password"
          minLength={6} placeholder="At least 6 characters" value={formData.password} onChange={handleChange} />
        <Submit error={error} busy={isLoading}>{isLoading ? "Checking email…" : "Continue"}</Submit>
      </form>
      <GoogleOption onSuccess={handleGoogleSuccess} onError={handleGoogleError} />
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthPage>
  );
};

export default RegisterForm;
