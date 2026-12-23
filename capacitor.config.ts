import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "co.edu.evaluaciondocente1278.app",
  appName: "Evaluación Docente 1278",
  webDir: "capacitor-web",
  server: {
    url: "https://evaluacion-docente-1278.vercel.app",
    cleartext: false,
    errorPath: "index.html",
    allowNavigation: [
      "evaluacion-docente-1278.vercel.app",
      "*.supabase.co",
    ],
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
