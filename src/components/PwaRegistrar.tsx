"use client";

import { useEffect } from "react";
import {
  type BeforeInstallPromptEvent,
  isCapacitorNative,
  setDeferredInstallPrompt,
} from "@/lib/pwa-install";

export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredInstallPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    if ("serviceWorker" in navigator && !isCapacitorNative()) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Silencioso si el navegador bloquea service workers (ej. modo privado estricto)
      });
    }

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  return null;
}
