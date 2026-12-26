"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MatrixRain from "./MatrixRain";
import EcosystemFooter from "./EcosystemFooter";
import { useScriptLab } from "@/lib/ScriptLabProvider";
import {
  GOACTO_LINE,
  GUIDED_SETUP_LABEL,
  OPEN_SAMPLE_DAY_LABEL,
  sampleDayStart,
} from "@/lib/onboarding";

const BOOT_LINES = [
  "> boot: scriptlabos.v0.1",
  "> loading kernel .............. [ok]",
  "> mounting /dev/self .......... [ok]",
  "> spawning developer process .. [ok]",
  "> ready.",
];

export default function Splash() {
  const router = useRouter();
  const { state, hydrated, dispatch } = useScriptLab();
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState(false);
  const [echo, setEcho] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;
    const wakeUps = state.profile?.wakeUps ?? [];
    if (wakeUps.length === 0) return;
    const pick = wakeUps[Math.floor(Math.random() * wakeUps.length)];
    setEcho(pick.text);
  }, [hydrated, state.profile]);

  useEffect(() => {
    const i = setInterval(() => {
      setShown((n) => {
        if (n >= BOOT_LINES.length) {
          clearInterval(i);
          setDone(true);
          return n;
        }
        return n + 1;
      });
    }, 380);
    return () => clearInterval(i);
  }, []);

  const returning = hydrated && Boolean(state.profile);

  const openSampleDay = () => {
    dispatch(sampleDayStart());
    router.push("/dashboard");
  };

  useEffect(() => {
    if (!done || !hydrated) return;
    const advance = () => {
      if (state.profile) {
        router.push("/dashboard");
        return;
      }
      dispatch(sampleDayStart());
      router.push("/dashboard");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, hydrated, state.profile, router, dispatch]);

  return (
    <div className="relative w-full min-h-screen overflow-x-hidden overflow-y-auto bg-bg">
      <MatrixRain opacity={0.55} />
      <div className="absolute inset-0 bg-gradient-to-b from-bg/30 via-bg/60 to-bg" />
      <div className="relative z-10 flex flex-col items-center justify-center w-full min-h-screen text-center px-4 py-6">
        <h1 className="text-3xl sm:text-4xl md:text-5xl text-matrix crt-text font-bold tracking-tight max-w-full px-1">
          Welcome to ScriptLabOS
        </h1>
        <div className="crt-text mb-4 mt-4 animate-flicker">
          <div className="text-matrix text-4xl md:text-6xl font-bold tracking-tight">
            {"</>"} ScriptLabOS
          </div>
          <div className="text-matrix-dim tracking-[0.28em] sm:tracking-[0.4em] text-xs md:text-sm mt-3">
            B Y &nbsp; G O A C T O
          </div>
        </div>
        <div className="text-ink/90 max-w-lg mb-6 text-sm md:text-base leading-relaxed space-y-3">
          <p>Our lives are the result of the scripts we allow ourselves to run.</p>
          <p className="text-matrix font-semibold">We are the developers of our life.</p>
          <p className="text-ink/70 text-sm">Boot the OS.</p>
        </div>
        <div className="panel px-4 sm:px-6 py-4 text-left font-mono text-sm text-matrix w-full max-w-md">
          {BOOT_LINES.slice(0, shown).map((l) => (
            <div key={l} className="crt-text">
              {l}
            </div>
          ))}
          {shown < BOOT_LINES.length && (
            <span className="text-matrix animate-blink">_</span>
          )}
        </div>
        {done && echo && (
          <div className="mt-8 w-full max-w-md text-left">
            <div className="text-[10px] text-matrix-dim uppercase tracking-[0.35em] mb-2">
              // why you booted
            </div>
            <div className="text-ink/90 text-sm md:text-base italic crt-text">
              &ldquo;{echo}&rdquo;
            </div>
          </div>
        )}
        {done && returning && (
          <div className="mt-8 flex flex-col items-center gap-2">
            <button
              autoFocus
              className="btn btn-primary min-h-11"
              onClick={() => router.push("/dashboard")}
            >
              [ enter ]
            </button>
            <div className="text-[10px] text-muted tracking-[0.3em]">
              press enter or space
            </div>
          </div>
        )}
        {done && hydrated && !returning && (
          <div className="mt-8 flex flex-col items-center gap-3 w-full max-w-md">
            <button
              autoFocus
              type="button"
              className="btn btn-primary min-h-11 w-full justify-center"
              onClick={openSampleDay}
            >
              {OPEN_SAMPLE_DAY_LABEL}
            </button>
            <button
              type="button"
              className="btn min-h-11 w-full justify-center"
              onClick={() => router.push("/onboard")}
            >
              {GUIDED_SETUP_LABEL}
            </button>
            <div className="text-[10px] text-muted tracking-[0.2em]">
              press enter or space to open a sample day
            </div>
          </div>
        )}
        <div className="mt-8 text-center">
          <div className="text-xs text-ink/60 leading-relaxed">We are</div>
          <div className="text-sm text-matrix-dim font-semibold tracking-wide">
            {GOACTO_LINE}
          </div>
          <a
            href="https://GOACTO.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-matrix hover:text-matrix-dim transition-colors mt-1 inline-flex items-center justify-center min-h-[40px] py-2"
          >
            Learn more at GOACTO.com
          </a>
          <EcosystemFooter />
        </div>
      </div>
    </div>
  );
}
