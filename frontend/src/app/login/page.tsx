"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  ChevronDown,
  Eye,
  EyeOff,
  HeartHandshake,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { BrandLogo, Button } from "@/components/ui/Primitives";
import { EASE_PREMIUM, MOTION_DURATION } from "@/components/motion/MotionPrimitives";

const DEMO_ACCOUNTS = [
  {
    label: "Hospital Admin",
    name: "Dr. Ananya Rao",
    email: "admin@jeevansetu.health",
    password: "Admin@123",
    scope: "Operations, policies & team",
  },
  {
    label: "Care Coordinator",
    name: "Priya Deshpande",
    email: "coordinator@jeevansetu.health",
    password: "Coord@123",
    scope: "Patient follow-ups & approvals",
  },
  {
    label: "Clinical Reviewer",
    name: "Dr. Vikram Menon",
    email: "clinician@jeevansetu.health",
    password: "Clinic@123",
    scope: "Urgent care alerts",
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const demoModeEnabled = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to sign in. Please check your details and try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F5] lg:flex-row">
      {/* LEFT PANEL (~50%): Immersive Emerald Environment with Large Cardless 3D Mascot */}
      <div className="safety-surface relative flex flex-col justify-between overflow-hidden px-7 pt-8 pb-6 text-white lg:w-[50%] lg:min-h-screen lg:px-12 lg:pt-10 lg:pb-8">
        {/* Atmospheric emerald/jade directional lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[78%]"
          style={{
            background:
              "radial-gradient(52% 62% at 52% 56%, rgba(25,167,122,0.38) 0%, rgba(16,63,51,0) 74%), radial-gradient(34% 38% at 24% 82%, rgba(232,182,94,0.14) 0%, rgba(16,63,51,0) 72%)",
          }}
        />

        {/* Delicate Orbital Paths */}
        <svg
          aria-hidden="true"
          viewBox="0 0 640 520"
          className="pointer-events-none absolute left-1/2 bottom-0 h-[75%] w-[95%] -translate-x-1/2 opacity-40"
        >
          <ellipse
            cx="320"
            cy="300"
            rx="255"
            ry="150"
            transform="rotate(-8 320 300)"
            fill="none"
            stroke="#7CE0BD"
            strokeOpacity="0.45"
            strokeWidth="1.3"
            strokeDasharray="6 9"
          />
          <ellipse
            cx="320"
            cy="300"
            rx="195"
            ry="205"
            transform="rotate(14 320 300)"
            fill="none"
            stroke="#E8B65E"
            strokeOpacity="0.32"
            strokeWidth="1"
          />
        </svg>

        {/* Top Brand + Concise Headline */}
        <div className="relative z-20 space-y-6">
          <Link href="/" className="inline-block w-fit" aria-label="JeevanSetu Home">
            <BrandLogo inverted subtitle="Beyond reminders. Towards resolution." />
          </Link>

          <div className="max-w-md">
            <h1 className="font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] sm:text-4xl xl:text-[50px]">
              Better connected.
              <br />
              <span className="text-[#8CE6C4]">Better cared for.</span>
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#CFE5DB]">
              Every follow-up, conversation and care team action in one calm workspace.
            </p>
          </div>
        </div>

        {/* Centerpiece: Large Open-Air 3D Care Companion (~62% visual height on desktop) */}
        <div className="relative z-10 mt-6 flex flex-1 items-end justify-center lg:mt-2">
          {/* Notification 1 — One-time arrival (no continuous float) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.35, ease: EASE_PREMIUM }}
            className="hidden sm:flex absolute left-1 top-[8%] xl:left-4 z-20 items-center gap-2.5 rounded-2xl border border-white/20 bg-white/12 px-4 py-2.5 text-white backdrop-blur-md shadow-[0_14px_32px_rgba(0,0,0,0.18)]"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#19A77A] text-white">
              <CalendarCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold leading-tight">Follow-up confirmed</p>
              <p className="text-[11px] text-[#C8E4D7]">Tomorrow · 2:00 PM</p>
            </div>
          </motion.div>

          {/* Notification 2 — One-time sequential arrival */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.72, ease: EASE_PREMIUM }}
            className="hidden sm:flex absolute right-1 bottom-[22%] xl:right-5 z-20 items-center gap-2.5 rounded-2xl border border-white/20 bg-white/12 px-4 py-2.5 text-white backdrop-blur-md shadow-[0_14px_32px_rgba(0,0,0,0.18)]"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8B65E] text-[#103F33]">
              <HeartHandshake className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold leading-tight">Care team notified</p>
              <p className="text-[11px] text-[#C8E4D7]">Human oversight active</p>
            </div>
          </motion.div>

          <motion.img
            initial={prefersReducedMotion ? false : { y: 16, opacity: 0.92 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: MOTION_DURATION.cinematic, ease: EASE_PREMIUM }}
            src="/images/jeevansetu-mascot-hero.png"
            alt="JeevanSetu Care Companion"
            draggable={false}
            className="relative z-10 h-[330px] w-auto object-contain select-none drop-shadow-[0_28px_46px_rgba(0,0,0,0.36)] sm:h-[420px] lg:h-[62vh] lg:max-h-[590px]"
          />
        </div>

        <p className="relative z-20 mt-4 text-center text-[11.5px] text-[#B8D7CA]">
          JeevanSetu Care Companion · Operational coordination assistant
        </p>
      </div>

      {/* RIGHT PANEL (~50%): Calm, Welcoming Sign-In Experience */}
      <div className="flex flex-1 items-center justify-center px-6 py-12 lg:px-14">
        <motion.div
          initial={{ y: 14 }}
          animate={{ y: 0 }}
          transition={{ duration: MOTION_DURATION.section, ease: EASE_PREMIUM }}
          className="w-full max-w-[430px]"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4F6258] transition-colors hover:text-[#087F5B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to website
          </Link>

          <h2 className="mt-6 font-display text-[32px] font-bold tracking-[-0.025em] text-[#103F33] sm:text-[38px]">
            Welcome back.
          </h2>
          <p className="mt-1.5 text-[15px] text-[#5C6D64]">
            Authorized hospital staff sign in below.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#F3C7BF] bg-[#FDF0ED] px-4 py-3 text-[13px] text-[#B84130]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="block text-[13px] font-semibold text-[#172820]">
                Work email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@hospital.org"
                className="mt-1.5 w-full rounded-xl border border-[#D4E0D8] bg-white px-4 py-3.5 text-[15px] text-[#172820] shadow-xs transition-colors focus:border-[#087F5B] focus:outline-none focus:ring-2 focus:ring-[#087F5B]/20"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-[13px] font-semibold text-[#172820]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#D4E0D8] bg-white px-4 py-3.5 pr-11 text-[15px] text-[#172820] shadow-xs transition-colors focus:border-[#087F5B] focus:outline-none focus:ring-2 focus:ring-[#087F5B]/20"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#5C6D64] transition-colors hover:bg-[#E9F5EE] hover:text-[#103F33] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={submitting} size="lg" className="w-full py-3.5 text-[15px]">
              {submitting ? "Signing in..." : "Sign in"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {/* Clearly Separated Demo Access Toggle (only rendered in demo mode) */}
          {demoModeEnabled && (
            <div className="mt-8 border-t border-[#E2EAE4] pt-6">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#5C6D64]">
                  Synthetic demo access
                </span>
                <span className="rounded-full bg-[#E9F5EE] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#087F5B]">
                  Sample data only
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDemoOpen((o) => !o)}
                aria-expanded={demoOpen}
                className="flex w-full items-center justify-between rounded-xl border border-[#D4E2D9] bg-white px-4 py-3 text-left text-[13.5px] font-semibold text-[#103F33] transition-colors hover:bg-[#E9F5EE]/60 cursor-pointer"
              >
                <span>Explore demo workspace</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#087F5B] transition-transform duration-200 ${
                    demoOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {demoOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                    className="overflow-hidden"
                  >
                    <p className="mt-3 text-[12px] text-[#5C6D64]">
                      Select a synthetic demo role to explore sample hospital data:
                    </p>
                    <div className="mt-2.5 space-y-2">
                      {DEMO_ACCOUNTS.map((acct) => {
                        const selected = email === acct.email;
                        return (
                          <button
                            key={acct.email}
                            type="button"
                            onClick={() => {
                              setEmail(acct.email);
                              setPassword(acct.password);
                              setError(null);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-[13px] transition-all cursor-pointer ${
                              selected
                                ? "border-[#087F5B] bg-[#E9F5EE]"
                                : "border-[#DFE7E1] bg-white hover:border-[#087F5B]/45"
                            }`}
                          >
                            <div>
                              <p className="font-semibold text-[#172820]">
                                {acct.label}{" "}
                                <span className="font-normal text-[#5C6D64]">· {acct.name}</span>
                              </p>
                              <p className="text-[11.5px] text-[#5C6D64]">{acct.scope}</p>
                            </div>
                            <span className="text-[11px] font-semibold text-[#087F5B]">
                              Select
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
