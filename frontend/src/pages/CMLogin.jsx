
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  GraduationCap,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

import { cmApi } from "../api/cmApi";

const CMLogin = () => {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await cmApi.login(username, password);

      navigate("/cm/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-5 py-10">

      <div className="w-full max-w-md">

        {/* Brand */}
        <div className="text-center mb-9">

          <div className="w-16 h-16 bg-blue-100 text-[#2D59B2] rounded-2xl flex items-center justify-center mx-auto mb-5">
            <GraduationCap size={34} />
          </div>

          <h1 className="text-xl font-bold text-[#2D59B2]">
            College Catalogue
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Management Portal
          </p>

        </div>

        {/* Login Card */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl shadow-slate-200/50 p-7 sm:p-9">

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-800">
              Manager Login
            </h2>

            <p className="text-sm text-slate-500 mt-2">
              Sign in to manage your college information.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">

            {/* Username */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Username
              </label>

              <input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
                className="w-full h-12 px-4 rounded-lg border border-slate-200 bg-white text-slate-800 text-sm outline-none transition focus:border-[#2D59B2] focus:ring-4 focus:ring-blue-100"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Password
              </label>

              <div className="relative">

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full h-12 px-4 pr-12 rounded-lg border border-slate-200 bg-white text-slate-800 text-sm outline-none transition focus:border-[#2D59B2] focus:ring-4 focus:ring-blue-100"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-100 text-red-600 rounded-lg px-4 py-3 text-sm">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 flex items-center justify-center gap-2 rounded-lg bg-[#2D59B2] hover:bg-[#234990] text-white font-semibold text-sm transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Signing in..." : "Sign In"}

              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          <div className="border-t border-slate-100 mt-7 pt-5 text-center">
            <p className="text-xs text-slate-400">
              Authorized college managers only
            </p>
          </div>

        </div>

        <p className="text-center text-xs text-slate-400 mt-7">
          College Catalogue Management System
        </p>

      </div>

    </div>
  );
};

export default CMLogin;
