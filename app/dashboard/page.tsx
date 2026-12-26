"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import NavBar from "@/components/NavBar";
import BuildStatusHUD from "@/components/BuildStatusHUD";
import QuickLogWidget from "@/components/QuickLogWidget";
import ReturnLoopActions from "@/components/ReturnLoopActions";
import { useScriptLab } from "@/lib/ScriptLabProvider";

export default function DashboardPage() {
  const { state, hydrated } = useScriptLab();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !state.profile) router.replace("/");
  }, [hydrated, state.profile, router]);

  if (!hydrated || !state.profile) return null;
  return (
    <>
      <NavBar />
      <BuildStatusHUD />
      <div className="max-w-6xl mx-auto px-4 -mt-2 mb-4">
        <ReturnLoopActions />
      </div>
      <QuickLogWidget />
    </>
  );
}
