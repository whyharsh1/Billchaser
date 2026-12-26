"use client";

import SponsorBar from "../components/SponsorBar";
import BrandMark from "../components/BrandMark";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("error") === "confirmation_failed") {
      setError(
        "This email confirmation link is invalid or expired. Go to Create account, enter your email, and choose Resend confirmation email."
      );
    }
  }, []);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (loginError) {
        if (/legacy api keys are disabled/i.test(loginError.message)) {
          setError(
            "BillChaser's sign-in configuration is outdated. The site is still sending a disabled Supabase legacy key. The site administrator must update the publishable key and redeploy. Your password is not the issue."
          );
        } else {
          setError(loginError.message);
        }
        return;
      }

      const requestedNext = new URLSearchParams(window.location.search).get("next");
      const safeNext =
        requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//")
          ? requestedNext
          : "/dashboard";
      router.push(safeNext);
      router.refresh();
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "We couldn't sign you in. Please try again."
      );
    } finally {
      setLoading(false);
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
              Welcome back
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Sign in to your account
            </h1>
            <p className="mt-3 text-sm leading-6 text-violet-100/60">
              Manage invoices and automate your payment follow-ups.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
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
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full rounded-xl border border-white/10 bg-[#0d071c]/80 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-sm text-violet-300 transition hover:text-white"
              >
                Forgot password?
              </Link>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-300">
                {error}
              </p>
            )}

            {message && (
              <p role="status" className="rounded-xl border border-violet-400/20 bg-violet-500/10 p-3 text-sm text-violet-200">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-4 text-sm font-bold text-white shadow-[0_0_30px_rgba(139,92,246,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_0_40px_rgba(139,92,246,0.55)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in to BillChaser →"}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-violet-100/60">
            Don't have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-violet-300 hover:text-white"
            >
              Create account
            </Link>
          </p>
          <p className="mt-5 text-center text-xs leading-6 text-violet-100/55">
            <Link href="/terms" className="font-semibold text-violet-200 underline underline-offset-2 hover:text-white">Terms of Service</Link>
            {" · "}
            <Link href="/privacy" className="font-semibold text-violet-200 underline underline-offset-2 hover:text-white">Privacy Policy</Link>
            {" · "}<Link href="/refunds" className="font-semibold text-violet-200 underline underline-offset-2 hover:text-white">Refunds &amp; Cancellations</Link>
          </p>
        </section>

        <p className="mt-7 text-center text-xs text-violet-200/40">
          Secure invoice management · BillChaser
        </p>
      </div>
    </main>
  );
}
