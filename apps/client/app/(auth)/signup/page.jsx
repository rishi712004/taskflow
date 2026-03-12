// apps/client/app/(auth)/signup/page.jsx
"use client";

import { useState }          from "react";
import { useRouter }         from "next/navigation";
import Link                  from "next/link";
import { authAPI, saveAuth } from "@/lib/api";
import { isValidEmail, isValidPassword, cn } from "@/lib/utils";

export default function SignupPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name:            "",
    email:           "",
    password:        "",
    confirmPassword: "",
  });
  const [errors,    setErrors]    = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [apiError,  setApiError]  = useState(null);

  // ─── Password Strength ─────────────────────────────────────────
  const getPasswordStrength = (password) => {
    if (!password)          return { score: 0, label: "",          color: "" };
    if (password.length < 8) return { score: 1, label: "Too short", color: "bg-red-400" };

    let score = 0;
    if (password.length >= 8)                    score++;
    if (/[A-Z]/.test(password))                  score++;
    if (/[0-9]/.test(password))                  score++;
    if (/[^A-Za-z0-9]/.test(password))           score++;

    const levels = [
      { score: 1, label: "Weak",   color: "bg-red-400"    },
      { score: 2, label: "Fair",   color: "bg-yellow-400" },
      { score: 3, label: "Good",   color: "bg-blue-400"   },
      { score: 4, label: "Strong", color: "bg-green-400"  },
    ];

    return levels[score - 1] || levels[0];
  };

  const strength = getPasswordStrength(form.password);

  // ─── Field Change ──────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
    if (apiError)     setApiError(null);
  };

  // ─── Validation ────────────────────────────────────────────────
  const validate = () => {
    const errs = {};

    if (!form.name.trim())
      errs.name = "Name is required";
    else if (form.name.trim().length < 2)
      errs.name = "Name must be at least 2 characters";

    if (!form.email)
      errs.email = "Email is required";
    else if (!isValidEmail(form.email))
      errs.email = "Enter a valid email address";

    if (!form.password)
      errs.password = "Password is required";
    else if (!isValidPassword(form.password))
      errs.password = "Password must be at least 8 characters";

    if (!form.confirmPassword)
      errs.confirmPassword = "Please confirm your password";
    else if (form.password !== form.confirmPassword)
      errs.confirmPassword = "Passwords do not match";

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
      const data = await authAPI.signup({
        name:     form.name.trim(),
        email:    form.email,
        password: form.password,
      });
      saveAuth(data.token, data.user);
      router.push("/dashboard");
    } catch (err) {
      setApiError(err.message || "Signup failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Input Class Helper ────────────────────────────────────────
  const inputClass = (field) => cn(
    "w-full px-4 py-2.5 rounded-lg border text-sm outline-none transition-all",
    "placeholder:text-gray-400",
    "focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
    errors[field]
      ? "border-red-400 bg-red-50"
      : "border-gray-300 bg-white hover:border-gray-400"
  );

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
          <h1 className="text-2xl font-bold text-gray-900">Create your account</h1>
          <p className="text-gray-500 text-sm mt-1">Start managing background jobs today</p>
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

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Full name
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="John Doe"
              autoComplete="name"
              className={inputClass("name")}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600">{errors.name}</p>
            )}
          </div>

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
              className={inputClass("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Password
            </label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              autoComplete="new-password"
              className={inputClass("password")}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">{errors.password}</p>
            )}

            {/* Password strength meter */}
            {form.password && (
              <div className="mt-2 animate-fade-in">
                <div className="flex gap-1 mb-1">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={cn(
                        "h-1 flex-1 rounded-full transition-all duration-300",
                        i <= strength.score ? strength.color : "bg-gray-200"
                      )}
                    />
                  ))}
                </div>
                <p className="text-xs text-gray-500">
                  Strength:{" "}
                  <span className={cn(
                    "font-medium",
                    strength.score <= 1 ? "text-red-500"    :
                    strength.score === 2 ? "text-yellow-500" :
                    strength.score === 3 ? "text-blue-500"   :
                    "text-green-500"
                  )}>
                    {strength.label}
                  </span>
                </p>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Confirm password
            </label>
            <input
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              autoComplete="new-password"
              className={cn(
                inputClass("confirmPassword"),
                // Show green border when passwords match
                form.confirmPassword && form.password === form.confirmPassword &&
                "border-green-400 bg-green-50 focus:ring-green-500 focus:border-green-500"
              )}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
            )}
            {/* Passwords match indicator */}
            {form.confirmPassword && form.password === form.confirmPassword && (
              <p className="mt-1 text-xs text-green-600 flex items-center gap-1">
                <span>✓</span> Passwords match
              </p>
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
                Creating account...
              </span>
            ) : (
              "Create account"
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-xs text-gray-400 bg-white px-2">
            Already have an account?
          </div>
        </div>

        {/* Login Link */}
        <Link
          href="/login"
          className={cn(
            "block w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-center transition-all",
            "border border-gray-300 text-gray-700",
            "hover:bg-gray-50 hover:border-gray-400 active:scale-[0.98]"
          )}
        >
          Sign in instead
        </Link>

      </div>
    </div>
  );
}