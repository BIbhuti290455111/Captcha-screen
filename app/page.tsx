"use client";

import Script from "next/script";
import { useState, useTransition, useEffect, useRef, useCallback } from "react";
import { verifyCaptcha } from "./api/captcha-verify";

type Status = { success: boolean | null; message: string };

declare global {
  interface Window {
    turnstile?: { reset: () => void };
    ReactNativeWebView?: { postMessage: (message: string) => void };
    onCaptchaSuccess?: (token: string) => void;
  }
}

export default function Home() {
  const [status, setStatus] = useState<Status>({ success: null, message: "" });
  const [isPending, startTransition] = useTransition();
  const [showResubmitButton, setShowResubmitButton] = useState(false);

  const processingRef = useRef(false);

  const handleCaptchaSuccess = useCallback((token: string) => {
    if (processingRef.current || !token) return;

    processingRef.current = true;
    setShowResubmitButton(false);

    startTransition(async () => {
      try {
        const result = await verifyCaptcha(token);

        if (result.success) {
          setStatus({ success: true, message: "" });
          window.ReactNativeWebView?.postMessage("captcha:submitted");
        } else {
          setStatus({
            success: false,
            message:
              result["error-codes"]?.join(", ") ?? "Verification failed.",
          });

          window.ReactNativeWebView?.postMessage("captcha:failed");
          setShowResubmitButton(true);
        }
      } catch {
        setStatus({
          success: false,
          message: "Something went wrong. Please try again.",
        });

        window.ReactNativeWebView?.postMessage("captcha:failed");
        setShowResubmitButton(true);
      } finally {
        processingRef.current = false;
      }
    });
  }, []);

  useEffect(() => {
    window.onCaptchaSuccess = handleCaptchaSuccess;

    return () => {
      delete window.onCaptchaSuccess;
    };
  }, [handleCaptchaSuccess]);

  const handleRetry = () => {
    setStatus({ success: null, message: "" });
    setShowResubmitButton(false);
    processingRef.current = false;
    window.turnstile?.reset();
  };

  return (
    <div className="flex flex-col bg-white min-h-screen justify-start items-center">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
      />

      <div className="bg-white px-5 py-20">
        <h1 style={{ color: "#333", marginBottom: "15px", fontWeight: "bold" }}>
          SYNERGY SKILLS
        </h1>
        <h2 style={{ color: "#333", marginBottom: "15px" }}>
          🎯 Captcha Verification
        </h2>
        <p style={{ color: "#666", marginBottom: "20px", fontSize: "14px" }}>
          Automatically adapts based on risk. May show an interactive challenge
          if needed.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
          <div
            className="cf-turnstile"
            data-sitekey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
            data-theme="light"
            data-size="normal"
            data-callback="onCaptchaSuccess"
          />

          {showResubmitButton && (
            <button
              type="submit"
              onClick={handleRetry}
              style={{
                padding: "12px",
                backgroundColor: "#f48120",
                color: "white",
                border: "none",
                borderRadius: "4px",
                fontSize: "16px",
                cursor: isPending ? "not-allowed" : "pointer",
                opacity: isPending ? 0.7 : 1,
              }}
            >
              Retry CAPTCHA
            </button>
          )}

          {status.success === true && (
            <p style={{ color: "green" }}>Form submitted successfully!</p>
          )}
          {status.success === false && (
            <p style={{ color: "red" }}>
              Failed to submit form. {status.message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
