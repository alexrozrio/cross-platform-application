import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { setBaseUrl } from "@workspace/api-client-react";
import App from "./App";
import { getConfiguredApiBaseUrl } from "./lib/api-base-url";
import { initDevicePreferences } from "./lib/device-preferences";
import "./index.css";

initDevicePreferences();

setBaseUrl(getConfiguredApiBaseUrl());

if (Capacitor.isNativePlatform()) {
  document.documentElement.classList.add("capacitor-native");
}

if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android") {
  document.documentElement.classList.add("capacitor-android");
}

createRoot(document.getElementById("root")!).render(<App />);
