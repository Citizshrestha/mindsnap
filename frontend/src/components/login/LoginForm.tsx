import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { login, googleLogin } from "../../api/auth";
import { AuthPage, AuthField, GoogleOption, Submit } from "../auth/AuthPage";
import axios from "axios";
import type { CredentialResponse } from "@react-oauth/google";
import { useDispatch } from "react-redux";
import { setUser } from "../../redux/slices/authSlice";
import { setUserId, setUsername, setEmail } from "../../redux/slices/userSlice";


type FormData = {
  email: string;
  password: string;
  rememberMe: boolean;
};

const LoginForm: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    try {
      const savedEmail = localStorage.getItem("rememberedEmail");
      if (savedEmail) {
        setFormData((prev) => ({ ...prev, email: savedEmail, rememberMe: true }));
      }
    } catch (err) {
      console.error("Error accessing localStorage:", err);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    setError(null);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); // This prevents the default form submission behavior
    
    if (isLoading) return; // Prevent multiple submissions
    
    setIsLoading(true);
    setError(null);

    try {
      if (!formData.email || !formData.password) {
        throw new Error("Please fill in all fields");
      }

      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        throw new Error("Please enter a valid email address");
      }

      if (formData.rememberMe) {
        localStorage.setItem("rememberedEmail", formData.email);
      } else {
        localStorage.removeItem("rememberedEmail");
      }

      const response = await login(formData.email, formData.password);
      
      // Set Redux state
      dispatch(setUser({
        _id: response._id,
        username: response.username,
        fullname: response.username, // Use username as fallback for fullname
        profilePicture: "",
        email: response.email,
      }));
      
      dispatch(setUserId(response._id));
      dispatch(setUsername(response.username));
      dispatch(setEmail(response.email));
      
      toast.success("Login successful!");
      navigate("/home");
    } catch (err: unknown) {
      let errorMessage = "An unexpected error occurred. Please try again.";
      
      if (axios.isAxiosError(err)) {
        // Handle Axios errors
        if (err.response) {
          // The server responded with an error status
          errorMessage = err.response.data?.message || "Invalid credentials. Please try again.";
        } else if (err.request) {
          // The request was made but no response was received
          errorMessage = "Network error. Please check your connection.";
        }
      } else if (err instanceof Error) {
        // Handle regular JS errors
        errorMessage = err.message;
      }
      
      // Set the error state to display in the form
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    try {
      setIsLoading(true);
      setError(null);

      if (!credentialResponse.credential) {
        throw new Error("No credential received from Google.");
      }

      // Call our API helper
      const response = await googleLogin(credentialResponse.credential);
      
      // Set Redux state
      dispatch(setUser({
        _id: response._id,
        username: response.username,
        fullname: response.username, // Use username as fallback for fullname
        profilePicture: "",
        email: response.email,
      }));
      
      dispatch(setUserId(response._id));
      dispatch(setUsername(response.username));
      dispatch(setEmail(response.email));
      
      toast.success(`Welcome ${response.username || "User"}!`);
      navigate("/home");
    } catch (error) {
      let errorMessage = "Google login failed";
      
      if (axios.isAxiosError(error)) {
        errorMessage = error.response?.data?.message || errorMessage;
        // If the error is "no account found", redirect to register
        if (errorMessage.includes("No account found")) {
          toast.info("No account found. Please register first.");
          navigate("/register");
          return;
        }
      }
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPage title="Welcome" accent="back!" description="Log in to catch up with your people.">
      <form onSubmit={handleSubmit} aria-busy={isLoading}>
        <AuthField name="email" label="Email address" type="email" autoComplete="username"
          placeholder="you@example.com" value={formData.email} onChange={handleChange} />
        <AuthField name="password" label="Password" type="password" autoComplete="current-password"
          placeholder="Enter your password" value={formData.password} onChange={handleChange} />
        <div className="auth-options">
          <label>
            <input type="checkbox" name="rememberMe" checked={formData.rememberMe} onChange={handleChange} />
            Remember email
          </label>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        <Submit error={error} busy={isLoading}>{isLoading ? "Logging in…" : "Log in"}</Submit>
      </form>
      <GoogleOption onSuccess={handleGoogleSuccess}
        onError={() => setError("Google login failed. Please try again.")} />
      <p className="auth-switch">New to MindSnap? <Link to="/register">Create an account</Link></p>
    </AuthPage>
  );
};

export default LoginForm;
