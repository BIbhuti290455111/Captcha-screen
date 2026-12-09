"use server";

type TurnstileResult = {
  success: boolean;
  hostname?: string;
  "error-codes"?: string[];
};

export async function verifyCaptcha(token: string): Promise<TurnstileResult> {
  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
        body: JSON.stringify({
          secret: process.env.TURNSTILE_SECRET_KEY,
          response: token,
        }),
      },
    );

    return (await response.json()) as TurnstileResult;
  } catch (error) {
    console.error("Turnstile validation error:", error);
    return { success: false, "error-codes": ["internal-error"] };
  }
}
