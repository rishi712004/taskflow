"use client";

import { useState }       from "react";
import { useRouter }      from "next/navigation";
import Link               from "next/link";
import { authAPI, saveAuth } from "@/lib/api";
import { isValidEmail, isValidPassword, cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();

  const [form,      setForm]      = useState({ email: "", password: "" });
  const [errors,    setErrors]    = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [apiError,  setApiError]  = useState(null);

  // ─── Field Change ──────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field error on change
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
    if (apiError)     setApiError(null);
  };

  // ─── Validation ────────────────────────────────────────────────
  const validate = () => {
    const errs = {};
    if (!form.email)                  errs.email    = "Email is required";
    else if (!isValidEmail(form.email)) errs.email  = "Enter a valid email";
    if (!form.password)               errs.password = "Password is required";
    else if (!isValidPassword(form.password)) errs.password = "Password must be at least 8 characters";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ─── Submit ────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setApiError(null);

    try {
      const data = await authAPI.login(form);
      saveAuth(data.token, data.user);
      router.push("/dashboard");
    } catch (err) {
      setApiError(err.message || "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">

      {/* Card */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 animate-fade-in">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-600 rounded-2xl mb-4 shadow-lg">
            <span className="text-2xl">⚡</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
          <p className="text-gray-500 text-sm mt-1">Sign in to your TaskFlow account</p>
        </div>

        {/* API Error Banner */}
        {apiError && (
          <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 animate-fade-in">
            <span className="text-red-500 text-lg">⚠️</span>
            <p className="text-red-700 text-sm">{apiError}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Email address
            </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              autoComplete="email"
              className={cn(
                "w-full px-4 py-2.5 rounded-lg border text-sm outline-none transition-all",
                "placeholder:text-gray-400",
                "focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
                errors.email
                  ? "border-red-400 bg-red-50"
                  : "border-gray-300 bg-white hover:border-gray-400"
              )}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-gray-700">
                Password
              </label>
            </div>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              autoComplete="current-password"
              className={cn(
                "w-full px-4 py-2.5 rounded-lg border text-sm outline-none transition-all",
                "placeholder:text-gray-400",
                "focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
                errors.password
                  ? "border-red-400 bg-red-50"
                  : "border-gray-300 bg-white hover:border-gray-400"
              )}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">{errors.password}</p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className={cn(
              "w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-all",
              "bg-blue-600 text-white shadow-sm",
              "hover:bg-blue-700 active:scale-[0.98]",
              "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2",
              isLoading && "opacity-70 cursor-not-allowed"
            )}
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Signing in...
              </span>
            ) : (
              "Sign in"
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-xs text-gray-400 bg-white px-2">
            New to TaskFlow?
          </div>
        </div>

        {/* Signup Link */}
        <Link
          href="/signup"
          className={cn(
            "block w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-center transition-all",
            "border border-gray-300 text-gray-700",
            "hover:bg-gray-50 hover:border-gray-400 active:scale-[0.98]"
          )}
        >
          Create an account
        </Link>

        {/* Demo credentials */}
        <div className="mt-6 p-3 bg-gray-50 rounded-lg border border-gray-200">
          <p className="text-xs text-gray-500 font-medium mb-1.5">Demo credentials</p>
          <p className="text-xs text-gray-600">📧 demo@taskflow.com</p>
          <p className="text-xs text-gray-600">🔑 demo1234</p>
        </div>

      </div>
    </div>
  );
}