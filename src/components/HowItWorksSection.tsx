"use client";

import { useEffect, useRef, useState } from "react";
import { BadgeCheck, PenLine, ReceiptText, Wallet } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Join with a wallet",
    detail: "Connect a Stellar Testnet wallet, pick your name, and get test money (NUSD).",
    Icon: Wallet,
  },
  {
    number: "02",
    title: "Add bills",
    detail: "Enter who owes whom and how much. NetSettle calculates the smallest set of payments.",
    Icon: ReceiptText,
  },
  {
    number: "03",
    title: "Everyone approves",
    detail: "Every person named in a bill reviews the plan and signs with their wallet.",
    Icon: PenLine,
  },
  {
    number: "04",
    title: "Paid together with proof",
    detail: "All payments run in one Stellar transaction with a bill fingerprint anyone can check.",
    Icon: BadgeCheck,
  },
] as const;

export default function HowItWorksSection() {
  const timelineRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      Promise.resolve().then(() => setProgress(1));
      return;
    }

    let rafId = 0;
    function updateProgress() {
      const el = timelineRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const anchor = window.innerHeight * 0.65;
      const ratio = rect.height > 0 ? (anchor - rect.top) / rect.height : 0;
      setProgress(Math.min(1, Math.max(0, ratio)));
    }

    function onScroll() {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateProgress);
    }

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section id="how-it-works" className="scroll-mt-20 bg-bg py-16 lg:py-24">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-[52ch] text-center">
          <h2 className="text-[1.75rem] font-semibold leading-tight text-text">
            How it <span className="accent-word">works</span>
          </h2>
          <p className="mt-2 text-base text-muted">
            Four steps from messy IOUs to one verified settlement.
          </p>
        </div>

        <div ref={timelineRef} className="relative">
          {/* Base line: left side on phones, centered on md+ screens. */}
          <div
            className="absolute top-4 bottom-4 left-5 w-0.5 -translate-x-1/2 bg-border md:left-1/2"
            aria-hidden="true"
          />
          {/* Accent progress fill driven by scroll position. */}
          <div
            className="absolute top-4 bottom-4 left-5 w-0.5 -translate-x-1/2 origin-top bg-accent md:left-1/2"
            style={{ transform: `scaleY(${progress})` }}
            aria-hidden="true"
          />

          <ol className="space-y-12 md:space-y-16">
            {STEPS.map((step, index) => {
              const isLeft = index % 2 === 0;
              const StepIcon = step.Icon;
              return (
                <li key={step.number} className="relative grid md:grid-cols-2">
                  {/* Solid bg mask behind the accent-tinted icon square so the line passes cleanly behind it. */}
                  <span
                    className="absolute top-0 left-5 z-10 -translate-x-1/2 rounded-[8px] bg-bg md:left-1/2"
                    aria-hidden="true"
                  >
                    <span className="icon-tile">
                      <StepIcon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                  </span>

                  <div
                    className={
                      isLeft
                        ? "pl-14 md:col-start-1 md:ml-auto md:max-w-[38ch] md:pr-12 md:pl-0 md:text-right"
                        : "pl-14 md:col-start-2 md:max-w-[38ch] md:pl-12"
                    }
                  >
                    <p className="text-sm font-medium tabular-nums text-muted">
                      {step.number}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold text-text">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-base text-muted">{step.detail}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
