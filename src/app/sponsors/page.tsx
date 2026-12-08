"use client";


import SponsorBar from "../components/SponsorBar";
import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

type FormState = {
  companyName: string;
  contactName: string;
  contactEmail: string;
  websiteUrl: string;
  message: string;
  faxNumber: string;
};

const initialForm: FormState = {
  companyName: "",
  contactName: "",
  contactEmail: "",
  websiteUrl: "",
  message: "",
  faxNumber: "",
};

const navClass =
  "rounded-xl border border-violet-300/15 bg-white/[0.045] px-4 py-3 text-sm font-semibold text-violet-100/80 transition hover:border-violet-300/40 hover:bg-violet-500/15 hover:text-white";

export default function SponsorsPage() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setNotice("");
    setError("");

    try {
      const response = await fetch("/api/sponsors/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to submit your application.");
      }

      setNotice(result.message || "Your application has been received.");
      setForm(initialForm);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function updateField(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#16072f] px-4 py-7 text-white sm:px-7 lg:px-10">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-72 left-[10%] h-[650px] w-[850px] rounded-full bg-violet-600/30 blur-[150px]" />
        <div className="absolute top-[10%] left-[-20%] h-[700px] w-[650px] rounded-full bg-purple-600/25 blur-[160px]" />
        <div className="absolute top-[5%] right-[-20%] h-[700px] w-[650px] rounded-full bg-fuchsia-600/20 blur-[160px]" />
        <div className="absolute bottom-[-350px] left-[25%] h-[750px] w-[900px] rounded-full bg-indigo-600/30 blur-[170px]" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#35106b]/35 via-transparent to-[#250743]/45" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px]">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-5 border-b border-violet-200/15 pb-7">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#8B20F5] text-2xl font-black text-white shadow-lg shadow-violet-500/25">
                B
              </span>
              <span className="text-3xl font-extrabold tracking-tight text-white">
                BillChaser<span className="text-violet-300">.</span>
              </span>
            </Link>
            <p className="mt-2 text-sm text-violet-100/55">
              Your business payments, under control.
            </p>
          </div>
          <nav className="flex flex-wrap gap-2">
            <Link href="/" className={navClass}>Home</Link>
            <Link
              href="/sponsors#application"
              aria-current="page"
              className="rounded-xl border border-violet-400/40 bg-violet-500/20 px-4 py-3 text-sm font-semibold text-white"
            >
              Sponsors
            </Link>
            <Link href="/login" className={navClass}>Log in</Link>
            <Link href="/signup" className={navClass}>Create account</Link>
          </nav>
        </header>

        <SponsorBar />

        <section className="py-16 text-center sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-violet-300">PARTNER WITH BILLCHASER</p>
          <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">
            Put your brand in front of business owners.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-violet-100/65">
            BillChaser is free to use and supported by a limited number of relevant sponsors.
            We plan to offer five placements at $9 per month each.
          </p>
          <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-violet-300/25 bg-violet-500/10 px-6 py-3">
            <span className="text-2xl font-bold">$9</span>
            <span className="text-sm text-violet-100/75">per sponsor · per month</span>
          </div>
        </section>

        <section id="application" className="mx-auto mt-16 max-w-3xl rounded-3xl border border-violet-300/20 bg-white/[0.045] p-7 shadow-2xl shadow-black/20 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-violet-300">SPONSOR APPLICATION</p>
          <h2 className="mt-3 text-3xl font-semibold">Tell us about your brand.</h2>
          <p className="mt-3 text-sm leading-6 text-violet-100/55">
            Send an application. We will review it and contact you about availability and next steps.
            Submitting this form does not reserve a slot or trigger a payment.
          </p>

          {notice ? (
            <div role="status" className="mt-7 rounded-xl border border-emerald-300/25 bg-emerald-500/10 p-4 text-sm text-emerald-200">
              {notice}
            </div>
          ) : null}
          {error ? (
            <div role="alert" className="mt-7 rounded-xl border border-rose-300/25 bg-rose-500/10 p-4 text-sm text-rose-200">
              {error}
            </div>
          ) : null}

          <form onSubmit={submitApplication} className="mt-7 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm text-violet-100/80">
                Company name *
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={form.companyName}
                  onChange={(event) => updateField("companyName", event.target.value)}
                  className="mt-2 w-full rounded-xl border border-violet-300/20 bg-[#100827] px-4 py-3 text-white outline-none focus:border-violet-400"
                  placeholder="Your company"
                />
              </label>
              <label className="block text-sm text-violet-100/80">
                Contact name *
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={form.contactName}
                  onChange={(event) => updateField("contactName", event.target.value)}
                  className="mt-2 w-full rounded-xl border border-violet-300/20 bg-[#100827] px-4 py-3 text-white outline-none focus:border-violet-400"
                  placeholder="Your name"
                />
              </label>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm text-violet-100/80">
                Work email *
                <input
                  required
                  type="email"
                  maxLength={254}
                  value={form.contactEmail}
                  onChange={(event) => updateField("contactEmail", event.target.value)}
                  className="mt-2 w-full rounded-xl border border-violet-300/20 bg-[#100827] px-4 py-3 text-white outline-none focus:border-violet-400"
                  placeholder="you@company.com"
                />
              </label>
              <label className="block text-sm text-violet-100/80">
                Website
                <input
                  type="url"
                  maxLength={500}
                  value={form.websiteUrl}
                  onChange={(event) => updateField("websiteUrl", event.target.value)}
                  className="mt-2 w-full rounded-xl border border-violet-300/20 bg-[#100827] px-4 py-3 text-white outline-none focus:border-violet-400"
                  placeholder="https://example.com"
                />
              </label>
            </div>

            <label className="block text-sm text-violet-100/80">
              What would you like to promote?
              <textarea
                rows={4}
                maxLength={2000}
                value={form.message}
                onChange={(event) => updateField("message", event.target.value)}
                className="mt-2 w-full rounded-xl border border-violet-300/20 bg-[#100827] px-4 py-3 text-white outline-none focus:border-violet-400"
                placeholder="Tell us about your product, audience and campaign."
              />
            </label>

            <label className="hidden" aria-hidden="true">
              Fax number
              <input
                tabIndex={-1}
                autoComplete="off"
                value={form.faxNumber}
                onChange={(event) => updateField("faxNumber", event.target.value)}
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-4 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit sponsorship application"}
            </button>
            <p className="text-center text-xs leading-5 text-violet-100/40">
              We will use your details only to review and respond to this sponsorship inquiry.
            </p>
          </form>
        </section>

        <footer className="mt-16 border-t border-white/10 py-8 text-center text-xs text-violet-100/40">
          © 2026 BillChaser. All rights reserved.
        </footer>
      </div>
    </main>
  );
}
