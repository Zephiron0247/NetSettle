import {
  ArrowDown,
  ArrowRight,
  House,
  Luggage,
  Ticket,
  UsersRound,
} from "lucide-react";
import AppSection from "@/components/AppSection";
import DemoSection from "@/components/DemoSection";
import Header from "@/components/Header";
import HeroDemoButton from "@/components/HeroDemoButton";
import HowItWorksSection from "@/components/HowItWorksSection";
import SocialLinks from "@/components/SocialLinks";

const USE_CASES = [
  {
    title: "Trips",
    detail:
      "One person pays for flights, another covers hotels, a third handles food, and everyone settles once at the end.",
    Icon: Luggage,
  },
  {
    title: "Flatmates",
    detail:
      "Split rent, utilities, and groceries across the month without passing cash back and forth every week.",
    Icon: House,
  },
  {
    title: "Clubs and events",
    detail:
      "Organizers front venue, printing, and snacks, then close the tab with a single checkable receipt.",
    Icon: Ticket,
  },
  {
    title: "Small teams",
    detail:
      "Cancel overlapping reimbursements between teammates before sending one final payout round.",
    Icon: UsersRound,
  },
] as const;

const GOOD_TO_KNOW = [
  "Runs on Stellar Testnet with test money (NUSD).",
  "Up to 19 people per settlement.",
  "A fingerprint of the bills is stored on Stellar, so later edits can be detected.",
] as const;

const PROOF_URL =
  "https://stellar.expert/explorer/testnet/tx/5e8df454a7480c2288a78882359686e4fa728f083b1ef78dcd4e36e1fa7baa56";

export default function Home() {
  return (
    <>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="bg-bg py-20 lg:py-28">
          <div className="mx-auto flex max-w-[1120px] flex-col items-center px-4 text-center sm:px-6 lg:px-8">
            <h1 className="max-w-[18ch] text-[clamp(2.25rem,6vw,4.25rem)] font-semibold leading-[1.08] tracking-tight text-text">
              Everyone owes someone. Pay only{" "}
              <span className="accent-word">what&apos;s left.</span>
            </h1>
            <p className="mt-6 max-w-[52ch] text-base leading-relaxed text-muted">
              NetSettle cancels out a group&apos;s debts and settles the rest in one
              Stellar transaction.
            </p>
            <div className="mt-8">
              <HeroDemoButton />
            </div>
          </div>
        </section>

        {/* Demo */}
        <section id="demo" className="scroll-mt-20 bg-surface py-16 lg:py-24">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
            <h2 className="mb-8 text-center text-[1.75rem] font-semibold leading-tight text-text">
              Watch it <span className="accent-word">net out</span>
            </h2>
            <DemoSection />
          </div>
        </section>

        {/* How it works */}
        <HowItWorksSection />

        {/* Where it helps (Use cases) */}
        <section id="use-cases" className="scroll-mt-20 bg-surface py-16 lg:py-24">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
            <h2 className="text-[1.75rem] font-semibold leading-tight text-text">
              Where it <span className="accent-word">helps</span>
            </h2>
            <dl className="mt-10 grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
              {USE_CASES.map((item) => {
                const ItemIcon = item.Icon;
                return (
                  <div key={item.title} className="use-case-item flex gap-4">
                    <span className="icon-tile mt-1" aria-hidden="true">
                      <ItemIcon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <div>
                      <dt className="text-base font-semibold text-text">
                        {item.title}
                      </dt>
                      <dd className="mt-2 text-base text-muted">{item.detail}</dd>
                    </div>
                  </div>
                );
              })}
            </dl>
          </div>
        </section>

        {/* Proof */}
        <section className="bg-bg py-16 lg:py-24">
          <div className="mx-auto max-w-[1120px] px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-[1.75rem] font-semibold leading-tight text-text">
              <span className="accent-word">Proof</span>
            </h2>

            <div className="mt-10 flex flex-col items-center justify-center gap-6 md:flex-row md:gap-8">
              <div className="flex-1">
                <p className="text-3xl font-semibold tabular-nums text-text sm:text-4xl">
                  15
                </p>
                <p className="mt-2 text-base text-muted">people tested</p>
              </div>

              <ArrowRight
                className="hidden h-5 w-5 shrink-0 text-muted md:block"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <ArrowDown
                className="h-5 w-5 shrink-0 text-muted md:hidden"
                strokeWidth={1.75}
                aria-hidden="true"
              />

              <div className="flex-1">
                <p className="text-3xl font-semibold tabular-nums text-text sm:text-4xl">
                  29 &rarr; 10
                </p>
                <p className="mt-2 text-base text-muted">
                  29 bills became 10 payments
                </p>
              </div>

              <ArrowRight
                className="hidden h-5 w-5 shrink-0 text-muted md:block"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <ArrowDown
                className="h-5 w-5 shrink-0 text-muted md:hidden"
                strokeWidth={1.75}
                aria-hidden="true"
              />

              <div className="flex-1">
                <p className="text-3xl font-semibold tabular-nums text-success sm:text-4xl">
                  805.50
                </p>
                <p className="mt-2 text-base tabular-nums text-muted">
                  moved instead of 1506.50
                </p>
              </div>
            </div>

            <p className="mt-8 text-sm">
              <a
                href={PROOF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all font-medium text-link underline underline-offset-4 transition-colors duration-150 hover:opacity-80"
              >
                View testnet transaction on Stellar Expert
              </a>
            </p>
          </div>
        </section>

        {/* Good to know */}
        <section className="bg-surface py-16 lg:py-20">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
            <h2 className="text-[1.75rem] font-semibold leading-tight text-text">
              Good to know
            </h2>
            <ul className="mt-6 max-w-[64ch] space-y-4 text-base text-muted">
              {GOOD_TO_KNOW.map((item) => (
                <li key={item} className="flex gap-4">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-muted"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* The app */}
        <section id="app" className="scroll-mt-20 bg-bg py-16 lg:py-24">
          <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
            <AppSection />
          </div>
        </section>
      </main>

      <footer className="bg-surface">
        <div className="mx-auto max-w-[1120px] px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div className="max-w-[40ch]">
              <p className="text-base font-semibold text-text">NetSettle</p>
              <p className="mt-2 text-sm text-muted">
                Cancel mutual group debts and settle what&apos;s left in one Stellar
                transaction.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-text">Explore</h2>
              <ul className="mt-2 space-y-2 text-sm text-muted">
                <li>
                  <a
                    href="#how-it-works"
                    className="inline-block py-1 opacity-80 transition-opacity hover:opacity-100"
                  >
                    How it works
                  </a>
                </li>
                <li>
                  <a
                    href="#use-cases"
                    className="inline-block py-1 opacity-80 transition-opacity hover:opacity-100"
                  >
                    Use cases
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-text">Connect</h2>
              <div className="mt-2 text-sm text-muted">
                <SocialLinks />
              </div>
            </div>
          </div>
          <p className="mt-8 border-t border-border pt-6 text-sm text-muted">
            © 2026 NetSettle. All rights reserved.
          </p>
        </div>
      </footer>
    </>
  );
}
