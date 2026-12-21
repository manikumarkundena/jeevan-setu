"use client";

import React, { useCallback, useState } from "react";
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
import { LivingParticleMascot } from "@/components/particles/LivingParticleMascot";
import { ParticleMorphShowcase } from "@/components/particles/ParticleMorphShowcase";
import { ProblemFlowStory } from "@/components/landing/ProblemFlowStory";
import { CareNetworkInteractive } from "@/components/landing/CareNetworkInteractive";
import { UnifiedScenarioExperience } from "@/components/landing/UnifiedScenarioExperience";
import { ConsoleShowcase } from "@/components/landing/ConsoleShowcase";
import type { ScenarioId } from "@/components/landing/scenariosData";
import type { NarrativeSnapshot } from "@/components/landing/useNarrativeController";

const NAV_ITEMS = [
  { href: "#console", label: "Product" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#experience", label: "Experience" },
  { href: "#safety", label: "Safety" },
];

export default function LandingPage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scenarioId, setScenarioId] = useState<ScenarioId>("missed");
  const [syncedPillar, setSyncedPillar] = useState<string>("patient");

  const handleSnapshotChange = useCallback((snap: NarrativeSnapshot) => {
    setSyncedPillar(snap.activePillar);
  }, []);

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
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1 transition-colors hover:text-[#087F5B] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-[#087F5B] after:transition-all after:duration-200 hover:after:w-full"
              >
                {item.label}
              </a>
            ))}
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
                  className="rounded-lg px-2.5 py-2 hover:bg-[#E9F5EE]"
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
        <section className="stardust-hero relative overflow-hidden -mt-[80px] pt-[110px] pb-12 lg:pt-[122px] lg:pb-16">
          <div className="stardust-grid pointer-events-none absolute inset-0 opacity-50" />

          <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-8 px-5 sm:px-8 lg:grid-cols-12 lg:gap-8">
            <div className="min-w-0 lg:col-span-6">
              <HeadlineWords
                lines={[
                  "No patient should",
                  "fall through the cracks",
                  "after discharge.",
                ]}
                highlightWords={["fall", "through", "cracks"]}
                className="type-hero text-[#103F33]"
              />

              <motion.p
                initial={{ y: 12 }}
                animate={{ y: 0 }}
                transition={{ duration: MOTION_DURATION.section, delay: 0.1, ease: EASE_PREMIUM }}
                className="type-body-lg mt-6 max-w-xl text-[#3F5349]"
              >
                JeevanSetu checks in after hospital discharge, listens when life gets in the way,
                and helps your care team bring every patient safely back on track.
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
                    className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-6 py-3.5 text-[15px] font-bold text-white shadow-[0_10px_28px_rgba(8,127,91,0.30)] transition-all duration-150 hover:bg-[#103F33] active:scale-[0.98]"
                  >
                    See how it works
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </MagneticWrap>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#CBDAD1] bg-white/95 px-6 py-3.5 text-[15px] font-bold text-[#103F33] shadow-xs transition-all duration-150 hover:border-[#087F5B]/45 hover:bg-[#E9F5EE]/75 active:scale-[0.98]"
                >
                  Launch Console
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

            <div className="min-w-0 lg:col-span-6">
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

        {/* LIVING INTELLIGENCE — Interactive Particle Morphing Band */}
        <section className="border-t border-[#DFE7E1] bg-white py-20 lg:py-28">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
            <ParticleMorphShowcase />
          </div>
        </section>

        {/* CHAPTER 7 — Care Continues Beyond Discharge (Deep Emerald Final CTA) */}
        <section className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:py-24">
          <ScrollReveal>
            <div className="safety-surface relative overflow-hidden rounded-[32px] px-8 pt-12 pb-0 text-white shadow-[0_28px_72px_-24px_rgba(16,63,51,0.45)] sm:px-14 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-16">
              <div className="pb-10 lg:col-span-8 lg:pb-0">
                <p className="text-[12.5px] font-bold uppercase tracking-[0.14em] text-[#E8B65E]">
                  Beyond reminders. Towards resolution.
                </p>
                <h2 className="type-section mt-4 text-white">
                  Care shouldn&apos;t end at discharge.
                </h2>
                <p className="type-body-lg mt-4 max-w-xl text-[#D0E4DA]">
                  Bring patients, conversations and hospital care teams together in one connected
                  journey.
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

              <div className="flex justify-center lg:col-span-4 lg:justify-end">
                <LivingParticleMascot
                  shape="teddy"
                  desktopCount={18000}
                  hybridBackingOpacity={0.18}
                  darkSurface
                  className="h-[240px] w-[240px] sm:h-[290px] sm:w-[290px]"
                />
              </div>
            </div>
          </ScrollReveal>
        </section>
      </main>

      <footer className="border-t border-[#DFE7E1] bg-white py-10">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <BrandLogo subtitle="Beyond reminders. Towards resolution." />
          <div className="flex flex-wrap items-center gap-7 text-[13.5px] font-semibold text-[#475950]">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} className="hover:text-[#087F5B]">
                {item.label}
              </a>
            ))}
            <Link href="/login" className="text-[#087F5B] hover:underline">
              Sign in →
            </Link>
          </div>
        </div>
        <div className="mx-auto mt-6 max-w-[1440px] border-t border-[#ECEFEA] px-5 pt-5 text-[12.5px] text-[#5C6D64] sm:px-8">
          Sample demonstration workspace · JeevanSetu supports post-discharge coordination and does
          not provide medical diagnosis or prescriptions.
        </div>
      </footer>
    </div>
  );
}
