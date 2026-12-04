import { useState } from "react";
import { clearCachedModelAssets } from "../lib/modelAssetCache.js";

const CONSENT_COOKIE = "3dbykd-model-cache";
const CONSENT_MAX_AGE = 60 * 60 * 24 * 180;

function readConsent() {
  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${CONSENT_COOKIE}=`));
  const choice = cookie?.slice(CONSENT_COOKIE.length + 1);
  return choice === "allow" || choice === "essential" ? choice : null;
}

function saveConsent(choice) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${choice}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  if (readConsent() !== choice) {
    throw new Error("Cookies are unavailable in this browser.");
  }
}

export default function CookieConsentBanner() {
  const [choice, setChoice] = useState(readConsent);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const isOpen = choice === null || isSettingsOpen;

  async function chooseConsent(nextChoice) {
    setError("");
    setIsSaving(true);
    try {
      saveConsent(nextChoice);
      if (nextChoice === "essential") {
        await clearCachedModelAssets();
      }
      setChoice(nextChoice);
      setIsSettingsOpen(false);
    } catch (consentError) {
      setError(
        nextChoice === "essential" && readConsent() === "essential"
          ? "Your choice was saved, but we couldn't remove the saved model files from this browser."
          : "We couldn't save your choice. Check your browser's cookie settings and try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      {isOpen ? (
        <section className="cookie-consent-banner" aria-labelledby="cookie-consent-title">
          <div className="cookie-consent-copy">
            <span className="cookie-consent-eyebrow">COOKIES & CACHING</span>
            <h2 id="cookie-consent-title">Choose what to save</h2>
            <p>
              Static website files are cached to speed up repeat visits. If you allow it,
              opened 3D model files are also saved on this device for faster repeat viewing.
              A small cookie remembers your choice. No advertising or analytics cookies are used.
            </p>
            {error && <p className="cookie-consent-error" role="alert">{error}</p>}
          </div>
          <div className="cookie-consent-actions">
            <button type="button" className="cookie-consent-essential" disabled={isSaving} onClick={() => chooseConsent("essential")}>
              Essential only
            </button>
            <button type="button" className="cookie-consent-allow" disabled={isSaving} onClick={() => chooseConsent("allow")}>
              Allow model caching
            </button>
          </div>
        </section>
      ) : (
        <button
          type="button"
          className="cookie-settings-trigger"
          aria-label="Cookie and caching settings"
          onClick={() => {
            setError("");
            setIsSettingsOpen(true);
          }}
        >
          Cookie settings
        </button>
      )}
    </>
  );
}
