
"use client";


import SponsorBar from "../components/SponsorBar";
import BrandMark from "../components/BrandMark";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/app/lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const supabase = createClient();

      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });

      if (resetError) {
        throw resetError;
      }

      setMessage(
        "If an account exists for this email, you will receive a password reset link. Please check your inbox."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="bc-auth flex min-h-screen items-center justify-center bg-[#080f20] px-5 py-12 text-white">
      <div className="w-full max-w-md">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center justify-center gap-3">
            <BrandMark size="md" />
            <span className="text-3xl font-extrabold">
              Bill<span className="text-blue-400">Chaser</span>.
            </span>
          </Link>
        </div>
        <SponsorBar />

        <div className="rounded-3xl border border-white/10 bg-[#111c32] p-7 shadow-2xl sm:p-10">
          <div className="mb-7">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-2xl">
              ✉
            </div>

            <h1 className="text-3xl font-extrabold">
              Forgot password?
            </h1>

            <p className="mt-3 leading-6 text-slate-400">
              No worries. Enter your registered email address and
              we’ll send you a link to reset your password.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-200"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/10 bg-[#0b1426] px-4 py-4 text-white outline-none transition placeholder:text-slate-500 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-500 px-5 py-4 font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Sending reset link..." : "Send reset link →"}
            </button>
          </form>

          {message && (
            <div
              role="status"
              className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm leading-6 text-emerald-300"
            >
              {message}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm leading-6 text-red-300"
            >
              {error}
            </div>
          )}

          <div className="my-7 h-px bg-white/10" />

          <p className="text-center text-sm text-slate-400">
            Remember your password?{" "}
            <Link
              href="/login"
              className="font-bold text-blue-400 hover:text-blue-300"
            >
              Back to login
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          © 2026 BillChaser. All rights reserved.
        </p>
      </div>
    </main>
  );
}
