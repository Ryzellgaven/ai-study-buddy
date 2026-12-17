import type { CapacitorConfig } from "@capacitor/cli";

const capacitorUrl =
  process.env.CAPACITOR_SERVER_URL ||
  "https://ai-study-buddy-v1-lyart.vercel.app";

const config: CapacitorConfig = {
  appId: "com.ryzellgaven.aistudybuddy",
  appName: "AI Study Buddy App",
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
