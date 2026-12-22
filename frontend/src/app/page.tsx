"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  HeartHandshake,
  Menu,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/Primitives";
import {
  EASE_PREMIUM,
  HeadlineWords,
  MagneticWrap,
  MOTION_DURATION,
  ScrollProgressRail,
  ScrollReveal,
} from "@/components/motion/MotionPrimitives";
import { MascotHeroStage } from "@/components/landing/MascotHeroStage";
import { ProblemFlowStory } from "@/components/landing/ProblemFlowStory";
import { CareNetworkInteractive } from "@/components/landing/CareNetworkInteractive";
import { UnifiedScenarioExperience } from "@/components/landing/UnifiedScenarioExperience";
import { ConsoleShowcase } from "@/components/landing/ConsoleShowcase";
import type { ScenarioId } from "@/components/landing/scenariosData";
import type { NarrativeSnapshot } from "@/components/landing/useNarrativeController";

const NAV_ITEMS = [
  { href: "#how-it-works", id: "how-it-works", label: "How it works" },
  { href: "#experience", id: "experience", label: "Experience" },
  { href: "#console", id: "console", label: "Product" },
  { href: "#safety", id: "safety", label: "Safety" },
];

const REPO_DOCS = [
  {
    href: "https://github.com/manikumarkundena/jeevan-setu/blob/main/docs/ARCHITECTURE.md",
    label: "Architecture",
  },
  {
    href: "https://github.com/manikumarkundena/jeevan-setu/blob/main/docs/DEMO_SCRIPT.md",
    label: "Demo script",
  },
  {
    href: "https://github.com/manikumarkundena/jeevan-setu/blob/main/docs/DEPLOYMENT.md",
    label: "Deployment",
  },
  {
    href: "https://github.com/manikumarkundena/jeevan-setu/blob/main/docs/LIMITATIONS.md",
    label: "Limitations",
  },
];

export default function LandingPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<string>("");
  const [scenarioId, setScenarioId] = useState<ScenarioId>("missed");
  const [syncedPillar, setSyncedPillar] = useState<string>("patient");

  const handleSnapshotChange = useCallback((snap: NarrativeSnapshot) => {
    setSyncedPillar(snap.activePillar);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ids = NAV_ITEMS.map((n) => n.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveNav(visible[0].target.id);
        }
      },
      { rootMargin: "-22% 0px -55% 0px", threshold: [0.05, 0.25, 0.5] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#172820]">
      <ScrollProgressRail />

      {/* Simplified Elevated Navigation */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-2 rounded-2xl border border-[#DAE4DD]/90 bg-white/90 px-4 shadow-[0_8px_28px_-14px_rgba(16,63,51,0.14)] backdrop-blur-md sm:px-6">
          <Link href="/" className="min-w-0 shrink" aria-label="JeevanSetu Home">
            <BrandLogo subtitle="Beyond reminders. Towards resolution." />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-[14.5px] font-semibold text-[#3C5046] lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative rounded-md px-1 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087F5B]/40 ${
                    isActive ? "text-[#073B32]" : "hover:text-[#087F5B]"
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="navActiveUnderline"
                      className="absolute bottom-0 left-1 right-1 h-[2px] rounded-full bg-[#087F5B]"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-[14.5px] font-semibold text-[#172820] transition-colors hover:bg-[#E9F5EE] hover:text-[#103F33]"
            >
              Sign in
            </Link>
            <MagneticWrap>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-5 py-2.5 text-[14.5px] font-bold text-white shadow-[0_6px_18px_rgba(8,127,91,0.28)] transition-all duration-150 hover:bg-[#103F33] active:scale-[0.98]"
              >
                Launch Console
                <ArrowRight className="h-4 w-4" />
              </Link>
            </MagneticWrap>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-xl border border-[#DFE7E1] bg-[#FAF9F5] p-2 text-[#172820] lg:hidden cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="mx-auto mt-2 max-w-[1440px] rounded-2xl border border-[#DFE7E1] bg-white p-5 shadow-xl lg:hidden">
            <div className="flex flex-col space-y-2 text-[15px] font-semibold text-[#172820]">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-2.5 py-2 transition-colors ${
                    activeNav === item.id
                      ? "bg-[#E9F5EE] text-[#073B32]"
                      : "hover:bg-[#E9F5EE]"
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <div className="grid grid-cols-2 gap-2.5 border-t border-[#DFE7E1] pt-3">
                <Link
                  href="/login"
                  className="rounded-xl border border-[#D4E2D9] py-2.5 text-center text-sm font-semibold"
                >
                  Sign in
                </Link>
                <Link
                  href="/login"
                  className="rounded-xl bg-[#087F5B] py-2.5 text-center text-sm font-bold text-white"
                >
                  Launch Console
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* CHAPTER 1 — Care Beyond Discharge (Immersive Emerald/Mint Hero) */}
        <section className="stardust-hero relative overflow-hidden -mt-[80px] pt-[98px] pb-8 lg:pt-[100px] lg:pb-10">
          <div className="stardust-grid pointer-events-none absolute inset-0 opacity-45" />

          <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-6 px-5 sm:px-8 lg:grid-cols-12 lg:gap-6">
            <div className="min-w-0 lg:col-span-5 xl:col-span-6">
              <HeadlineWords
                lines={[
                  "Care shouldn't end",
                  "at discharge.",
                ]}
                highlightWords={["end", "discharge."]}
                className="type-hero text-[#073B32]"
              />

              <motion.p
                initial={{ y: 12 }}
                animate={{ y: 0 }}
                transition={{ duration: MOTION_DURATION.section, delay: 0.1, ease: EASE_PREMIUM }}
                className="type-body-lg mt-6 max-w-xl text-[#3F5349]"
              >
                JeevanSetu helps care teams identify missed follow-ups, understand patient
                barriers and coordinate the next step through supervised WhatsApp conversations.
              </motion.p>

              <motion.div
                initial={{ y: 12 }}
                animate={{ y: 0 }}
                transition={{ duration: MOTION_DURATION.section, delay: 0.18, ease: EASE_PREMIUM }}
                className="mt-8 flex flex-wrap items-center gap-3.5"
              >
                <MagneticWrap>
                  <a
                    href="#experience"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-6 py-3.5 text-[15px] font-bold text-white shadow-[0_10px_28px_rgba(8,127,91,0.30)] transition-all duration-150 hover:bg-[#073B32] active:scale-[0.98]"
                  >
                    Explore patient journey
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </MagneticWrap>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#CBDAD1] bg-white/95 px-6 py-3.5 text-[15px] font-bold text-[#073B32] shadow-xs transition-all duration-150 hover:border-[#087F5B]/45 hover:bg-[#E9F5EE]/75 active:scale-[0.98]"
                >
                  Launch console
                </Link>
              </motion.div>

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-[#D8E3DC] pt-6 text-[13.5px] font-semibold text-[#3C5046]">
                <span className="inline-flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-[#087F5B]" />
                  Simple WhatsApp outreach
                </span>
                <span className="inline-flex items-center gap-2">
                  <HeartHandshake className="h-4 w-4 text-[#087F5B]" />
                  Resolves real barriers
                </span>
                <span className="inline-flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#087F5B]" />
                  Always human supervised
                </span>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7 xl:col-span-6">
              <MascotHeroStage />
            </div>
          </div>
        </section>

        {/* CHAPTERS 2 & 3 — When Life Interrupts Recovery → Gap Identified (Scroll-Driven, Warm Ivory) */}
        <section id="how-it-works" className="scroll-mt-24 bg-[#FAF9F5] py-20 lg:py-28">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
            <ScrollReveal>
              <ProblemFlowStory />
            </ScrollReveal>
          </div>
        </section>

        {/* CHAPTERS 4 & 5 — Signature Scroll-Driven Conversation & Timeline (Clean White) */}
        <section
          id="experience"
          className="scroll-mt-24 border-y border-[#DFE7E1] bg-white py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
            <UnifiedScenarioExperience
              scenarioId={scenarioId}
              onScenarioChange={setScenarioId}
              onSnapshotChange={handleSnapshotChange}
            />
          </div>
        </section>

        {/* SIMPLIFIED CARE ECOSYSTEM (Atmospheric Emerald Green) */}
        <section id="ecosystem" className="scroll-mt-24 stardust-section-mint border-b border-[#CFE0D5] py-20 lg:py-28">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
            <ScrollReveal>
              <CareNetworkInteractive syncedNodeId={syncedPillar} />
            </ScrollReveal>
          </div>
        </section>

        {/* CHAPTER 6 — Hospital Teams Retain Visibility & Control (High-Contrast #F3F6F4) */}
        <section id="console" className="scroll-mt-24 bg-[#F3F6F4] py-20 lg:py-28">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
            <ScrollReveal>
              <ConsoleShowcase activeScenarioId={scenarioId} />
            </ScrollReveal>
          </div>
        </section>

        {/* CALM SAFETY & HUMAN OVERSIGHT (Warm Ivory, Plain Language) */}
        <section id="safety" className="scroll-mt-24 border-t border-[#DFE7E1] bg-[#FAF9F5] py-20 lg:py-28">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
            <ScrollReveal>
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
                <div className="lg:col-span-5">
                  <p className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#087F5B]">
                    <ShieldCheck className="h-4 w-4" />
                    Safety &amp; oversight
                  </p>
                  <h2 className="type-section mt-4 text-[#103F33]">
                    Designed to support care teams — never replace them.
                  </h2>
                  <p className="type-body-lg mt-4 text-[#475950]">
                    JeevanSetu helps coordinate follow-ups and everyday barriers. It never
                    diagnoses, prescribes medication, or makes medical decisions on its own.
                  </p>
                  <p className="mt-5 border-l-2 border-[#E8B65E] pl-4 text-[13px] leading-relaxed text-[#6E5118]">
                    This showcase uses sample patient records for demonstration. Real clinical use
                    requires hospital review and approval.
                  </p>
                </div>

                <div className="grid grid-cols-1 divide-y divide-[#E4EBE6] sm:grid-cols-2 sm:gap-x-10 lg:col-span-7">
                  {[
                    {
                      icon: UserCheck,
                      title: "People stay in charge",
                      desc: "Care coordinators approve reschedules and review assistance requests before anything is finalized.",
                    },
                    {
                      icon: ShieldAlert,
                      title: "Urgent alerts go straight to staff",
                      desc: "Concerning symptoms trigger immediate emergency guidance and notify the clinical team.",
                    },
                    {
                      icon: Eye,
                      title: "Clear activity history",
                      desc: "Every conversation, approval, and follow-up update is saved cleanly inside the hospital workspace.",
                    },
                    {
                      icon: CheckCircle2,
                      title: "Respects patient choice",
                      desc: "Patients can reply naturally in their own language or opt out of automated messages at any time.",
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="flex items-start gap-4 py-6">
                        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#087F5B]" />
                        <div>
                          <h3 className="text-[16px] font-bold text-[#103F33]">{item.title}</h3>
                          <p className="mt-1.5 text-[14px] leading-relaxed text-[#5C6D64]">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* CHAPTER 7 — Care Continues Beyond Discharge (Deep Emerald Final CTA) */}
        <section className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:py-24">
          <ScrollReveal>
            <div className="safety-surface relative overflow-hidden rounded-[32px] px-8 pt-12 pb-0 text-white shadow-[0_28px_72px_-24px_rgba(16,63,51,0.45)] sm:px-14 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-14">
              {/* Subtle directional spotlight behind the closing companion */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 h-[85%] w-[52%]"
                style={{
                  background:
                    "radial-gradient(56% 64% at 68% 58%, rgba(25,167,122,0.34) 0%, rgba(16,63,51,0) 76%)",
                }}
              />
              <div className="relative z-10 pb-10 lg:col-span-7 lg:pb-0">
                <p className="text-[12.5px] font-bold uppercase tracking-[0.14em] text-[#E8B65E]">
                  Beyond reminders. Towards resolution.
                </p>
                <h2 className="type-section mt-4 text-white">
                  From discharge to recovery. Together.
                </h2>
                <p className="type-body-lg mt-4 max-w-xl text-[#D0E4DA]">
                  Bring patients, conversations and hospital care teams together in one connected
                  journey — with human oversight at every meaningful step.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <MagneticWrap>
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-[15px] font-bold text-[#103F33] shadow-lg transition-all duration-150 hover:bg-[#E9F5EE] active:scale-[0.98]"
                    >
                      Launch JeevanSetu
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </MagneticWrap>
                  <a
                    href="#experience"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-[15px] font-bold text-white transition-colors hover:bg-white/20"
                  >
                    See a patient journey
                  </a>
                </div>
              </div>

              <div className="relative z-10 flex justify-center lg:col-span-5 lg:justify-end">
                <img
                  src="/images/jeevansetu-mascot-hero.png"
                  alt="JeevanSetu Care Companion"
                  draggable={false}
                  className="h-[290px] w-auto object-contain select-none drop-shadow-[0_24px_34px_rgba(0,0,0,0.34)] sm:h-[340px] lg:h-[380px]"
                />
              </div>
            </div>
          </ScrollReveal>
        </section>
      </main>

      <footer className="border-t border-[#DFE7E1] bg-white py-12">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-5 sm:px-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo subtitle="Beyond reminders. Towards resolution." />
            <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-[#5C6D64]">
              Post-discharge care coordination that helps hospitals spot missed follow-ups,
              understand everyday obstacles, and keep care teams in control.
            </p>
          </div>
          <div className="md:col-span-3">
            <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#073B32]">
              Product
            </p>
            <ul className="mt-3 space-y-2 text-[13.5px] font-medium text-[#475950]">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="hover:text-[#087F5B]">
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <Link href="/login" className="font-semibold text-[#087F5B] hover:underline">
                  Launch Console →
                </Link>
              </li>
            </ul>
          </div>
          <div className="md:col-span-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#073B32]">
              Documentation
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[13.5px] font-medium text-[#475950]">
              {REPO_DOCS.map((doc) => (
                <li key={doc.href}>
                  <a
                    href={doc.href}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#087F5B]"
                  >
                    {doc.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-[1440px] border-t border-[#ECEFEA] px-5 pt-5 text-[12.5px] text-[#5C6D64] sm:px-8">
          Sample demonstration workspace · Synthetic patient records only · JeevanSetu supports
          post-discharge coordination and does not provide medical diagnosis or prescriptions.
        </div>
      </footer>
    </div>
  );
}
