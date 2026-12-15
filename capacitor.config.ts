import type { CapacitorConfig } from "@capacitor/cli";

const capacitorUrl =
  process.env.CAPACITOR_SERVER_URL || "https://ai-study-buddy.vercel.app";

const config: CapacitorConfig = {
  appId: "com.ryzellgaven.aistudybuddy",
  appName: "AI Study Buddy",
  webDir: "out",
  server: {
    url: capacitorUrl,
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
