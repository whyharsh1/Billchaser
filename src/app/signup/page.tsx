"use client";

import SponsorBar from "../components/SponsorBar";
import BrandMark from "../components/BrandMark";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase";

// Return the user to the same hostname and requested page after email confirmation.
function getAuthCallbackUrl() {
  const requestedNext = new URLSearchParams(window.location.search).get("next");
  const safeNext =
    requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/dashboard";
  const callbackUrl = new URL("/auth/callback", window.location.origin);
  callbackUrl.searchParams.set("next", safeNext);
  return callbackUrl.toString();
}

export default function SignupPage() {
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [resendMessage, setResendMessage] = useState("");

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setResendMessage("");

    if (password.length < 6) {
      setError("Your password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error: signupError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: getAuthCallbackUrl(),
        },
      });

      if (signupError) {
        setError(signupError.message);
        return;
      }

      setSuccess(
        "Account created! Check your inbox and confirm your email. The confirmation link will return you to BillChaser."
      );
    } catch (signupError) {
      setError(
        signupError instanceof Error
          ? signupError.message
          : "We could not create your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function resendConfirmation() {
    setError("");
    setResendMessage("");

    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setError("Enter your email address first.");
      return;
    }

    setResending(true);

    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: normalizedEmail,
        options: {
          emailRedirectTo: getAuthCallbackUrl(),
        },
      });

      if (resendError) {
        setError(resendError.message);
      } else {
        setResendMessage(
          "A new confirmation email has been requested. Check your inbox and spam folder."
        );
      }
    } catch (resendError) {
      setError(
        resendError instanceof Error
          ? resendError.message
          : "We could not resend the confirmation email. Please try again."
      );
    } finally {
      setResending(false);
    }
  }

  return (
    <main className="bc-auth relative flex min-h-screen items-center justify-center overflow-hidden bg-[#100827] px-5 py-12 text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[650px] w-[850px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#5b21b6]/25 blur-[150px]" />
        <div className="absolute -left-48 top-[-100px] h-[500px] w-[500px] rounded-full bg-[#7c3aed]/30 blur-[140px]" />
        <div className="absolute -right-48 top-[-80px] h-[500px] w-[500px] rounded-full bg-[#9333ea]/25 blur-[140px]" />
        <div className="absolute -bottom-64 left-1/4 h-[500px] w-[600px] rounded-full bg-[#6d28d9]/30 blur-[150px]" />
        <div className="absolute -bottom-64 right-[-100px] h-[450px] w-[500px] rounded-full bg-[#a855f7]/20 blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,#100827_100%)]" />
      </div>

      <div className="relative z-10 w-full max-w-[460px]">
        <Link href="/" className="flex items-center justify-center gap-3">
          <BrandMark size="sm" />
          <span className="text-2xl font-bold tracking-tight">
            BillChaser<span className="text-violet-400">.</span>
          </span>
        </Link>
        <SponsorBar />

        <section className="rounded-[28px] border border-violet-300/20 bg-[#160d2c]/75 p-7 shadow-[0_0_80px_rgba(124,58,237,0.20)] backdrop-blur-2xl sm:p-10">
          <div className="mb-8">
            <span className="mb-5 inline-flex rounded-full border border-violet-300/25 bg-violet-400/10 px-3 py-1.5 text-xs font-medium text-violet-200">
              Get started with BillChaser
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Create your account
            </h1>
            <p className="mt-3 text-sm leading-6 text-violet-100/60">
              Start managing invoices and automate your payment reminders.
            </p>
          </div>

          <form onSubmit={handleSignup} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-violet-100/85">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full rounded-xl border border-white/10 bg-[#0d071c]/80 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-violet-100/85">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                autoComplete="new-password"
                className="w-full rounded-xl border border-white/10 bg-[#0d071c]/80 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-violet-100/85">
                Confirm password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter your password again"
                autoComplete="new-password"
                className="w-full rounded-xl border border-white/10 bg-[#0d071c]/80 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">
                {error}
              </p>
            )}

            {success && (
              <div role="status" className="rounded-xl border border-green-400/20 bg-green-500/10 p-3 text-sm leading-6 text-green-200">
                {success}
                <Link href="/login" className="mt-2 block font-semibold underline">
                  Go to login →
                </Link>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-4 text-sm font-bold text-white shadow-[0_0_30px_rgba(139,92,246,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_0_40px_rgba(139,92,246,0.55)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create your account →"}
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-violet-300/15 bg-white/[0.035] p-4">
            <p className="text-sm text-violet-100/70">
              Already signed up but haven't confirmed your email?
            </p>
            <button
              type="button"
              onClick={resendConfirmation}
              disabled={resending || !email.trim()}
              className="mt-2 text-sm font-semibold text-violet-300 underline decoration-violet-400/50 underline-offset-4 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {resending ? "Sending confirmation email..." : "Resend confirmation email"}
            </button>
            {resendMessage && (
              <p role="status" className="mt-3 text-sm text-green-200">
                {resendMessage}
              </p>
            )}
          </div>

          <p className="mt-8 text-center text-sm text-violet-100/60">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-violet-300 hover:text-white"
            >
              Sign in
            </Link>
          </p>
          <p className="mt-5 text-center text-xs leading-6 text-violet-100/55">
            By creating an account, you agree to our{" "}
            <Link href="/terms" className="font-semibold text-violet-200 underline underline-offset-2 hover:text-white">Terms of Service</Link>
            {" "}and acknowledge our{" "}
            <Link href="/privacy" className="font-semibold text-violet-200 underline underline-offset-2 hover:text-white">Privacy Policy</Link>.
            {" "}<Link href="/refunds" className="font-semibold text-violet-200 underline underline-offset-2 hover:text-white">Refunds &amp; Cancellations</Link>.
          </p>
        </section>

        <p className="mt-7 text-center text-xs text-violet-200/40">
          Secure invoice management · BillChaser
        </p>
      </div>
    </main>
  );
}
