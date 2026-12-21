"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { CircleCrewFigure } from "../circles/CircleCrewFigure";
import "./AuthScreen.css";

type AuthAction =
  | {
      type: "signin";
      email: string;
      password: string;
    }
  | {
      type: "signup";
      email: string;
      password: string;
      username: string;
      displayName: string;
    };

export function AuthScreen({
  onLogin,
  onContinueAsGuest,
  onStartInvestorWalkthrough,
}: {
  onLogin: (action: AuthAction) => Promise<{
    requiresEmailConfirmation?: boolean;
  } | void>;
  onContinueAsGuest?: () => void;
  onStartInvestorWalkthrough?: () => void;
}) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [investorWalkthroughSelected, setInvestorWalkthroughSelected] = useState(false);

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!email || !email.includes("@")) {
      errors.email = "Please enter a valid email address";
    }

    if (!password || (mode === "signup" ? password.length < 12 : false)) {
      errors.password =
        mode === "signup"
          ? "Password must be at least 12 characters"
          : "Password is required";
    }

    if (mode === "signup") {
      if (!username || username.trim().length < 3) {
        errors.username = "Username must be at least 3 characters";
      } else if (!/^[a-zA-Z0-9_]{3,20}$/.test(username.trim())) {
        errors.username =
          "Username can only contain letters, numbers, and underscores";
      }

      if (!nickname || nickname.trim().length < 2) {
        errors.nickname = "Display name must be at least 2 characters";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submitAuthForm = async () => {
    console.log(
      "submitAuthForm called, mode:",
      mode,
      "isSubmitting:",
      isSubmitting,
    );
    if (isSubmitting) return;

    setError(null);
    setStatusMessage(
      mode === "signin" ? "Signing in..." : "Creating account...",
    );

    if (!validateForm()) {
      console.log("Form validation failed", fieldErrors);
      setStatusMessage(null);
      return;
    }

    console.log("Form validation passed, setting isSubmitting to true");
    setIsSubmitting(true);

    try {
      if (mode === "signup") {
        console.log("Calling onLogin for signup");
        const result = await onLogin({
          type: "signup",
          email: email.trim(),
          password,
          username: username.trim(),
          displayName: nickname.trim(),
        });
        if (result?.requiresEmailConfirmation) {
          setStatusMessage(
            "Account created. Check your email to verify it, then sign in.",
          );
          setIsSubmitting(false);
          return;
        }
      } else {
        console.log("Calling onLogin for signin");
        await onLogin({
          type: "signin",
          email: email.trim(),
          password,
        });
      }
    } catch (submitError) {
      console.warn(
        "Authentication failed:",
        submitError instanceof Error ? submitError.message : submitError,
      );
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Authentication failed.",
      );
      setStatusMessage(null);
      setIsSubmitting(false);
      return;
    }

    setStatusMessage("Success. Finishing sign-in...");
  };

  const handleButtonClick = () => {
    console.log("Button click handler called");
    void submitAuthForm();
  };

  const handleModeToggle = () => {
    if (isSubmitting) return;
    setMode(mode === "signin" ? "signup" : "signin");
    setFieldErrors({});
    setError(null);
    setStatusMessage(null);
  };

  return (
    <div className={`auth-screen auth-screen--${mode} app-viewport safe-area-top safe-area-bottom`}>
      <div className="auth-shell">
        <header className="auth-brand" aria-label="Dare">
          <span className="auth-brand-word">dare<span aria-hidden="true">.</span></span>
          <span className="auth-brand-note">made for your people</span>
        </header>

        <section className="auth-hero" aria-label="Welcome to Dare">
          <Image
            className="auth-hero-photo"
            src={mode === "signin" ? "/images/friend-circle-previews/circle-cover.webp" : "/images/friend-circle-previews/memory-rooftop-v2.webp"}
            alt="Close friends laughing together on a rooftop at night"
            fill
            priority
            sizes="(max-width: 480px) 100vw, 460px"
          />
          <div className="auth-hero-shade" />
          <div className="auth-hero-crew" aria-hidden="true">
            <div className="circle-crew-person"><CircleCrewFigure name="Mira" avatar="/images/friend-circle-previews/mira.webp" index={0} /></div>
            <div className="circle-crew-person"><CircleCrewFigure name="Rohan" avatar="/images/friend-circle-previews/rohan.webp" index={1} /></div>
            <div className="circle-crew-person"><CircleCrewFigure name="Tara" avatar="/images/friend-circle-previews/tara.webp" index={2} /></div>
          </div>
          <div className="auth-hero-copy">
            <p className="auth-kicker">{mode === "signin" ? "THE CIRCLE IS STILL HERE" : "THE STORY STARTS WITH YOU"}</p>
            <h1 className="auth-title">{mode === "signin" ? <>Back with <em>your people.</em></> : <>Find <em>your people.</em></>}</h1>
            <p className="auth-subtitle">{mode === "signin" ? "The jokes, dares and nights worth remembering." : "A place for the friends who just get it."}</p>
          </div>
        </section>

        <main className="auth-panel">
          <div className="auth-mode-switch">
            <button
              type="button"
              onClick={() => {
                if (mode !== "signin") handleModeToggle();
              }}
              disabled={isSubmitting}
              className={mode === "signin" ? "is-active" : ""}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                if (mode !== "signup") handleModeToggle();
              }}
              disabled={isSubmitting}
              className={mode === "signup" ? "is-active" : ""}
            >
              Sign up
            </button>
          </div>

          {error && (
            <div className="auth-alert auth-alert-error">
              <p>{error}</p>
            </div>
          )}

          {statusMessage && !error && (
            <div className="auth-alert auth-alert-status">
              <p>{statusMessage}</p>
            </div>
          )}

          <form
            className="auth-form mt-5 w-full space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              handleButtonClick();
            }}
          >
            {mode === "signup" && (
              <>
                <label className="auth-field">
                  <span>Username</span>
                <div className="auth-input-wrap">
                  <User size={18} className="auth-input-icon" />
                  <input
                    type="text"
                    name="username"
                    placeholder="Username"
                    value={username}
                    onChange={(e) => {
                      setUsername(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9_]/g, ""),
                      );
                      if (fieldErrors.username) {
                        setFieldErrors((prev) => ({ ...prev, username: "" }));
                      }
                    }}
                    className="auth-input"
                    autoComplete="username"
                    disabled={isSubmitting}
                    minLength={3}
                    maxLength={20}
                  />
                </div>
                </label>
                {fieldErrors.username && (
                  <p className="auth-field-error">{fieldErrors.username}</p>
                )}

                <label className="auth-field">
                  <span>Display name</span>
                <div className="auth-input-wrap">
                  <User size={18} className="auth-input-icon" />
                  <input
                    type="text"
                    name="nickname"
                    placeholder="Display name"
                    value={nickname}
                    onChange={(e) => {
                      setNickname(e.target.value);
                      if (fieldErrors.nickname) {
                        setFieldErrors((prev) => ({ ...prev, nickname: "" }));
                      }
                    }}
                    className="auth-input"
                    autoComplete="nickname"
                    disabled={isSubmitting}
                    minLength={2}
                  />
                </div>
                </label>
                {fieldErrors.nickname && (
                  <p className="auth-field-error">{fieldErrors.nickname}</p>
                )}
              </>
            )}

            <label className="auth-field">
              <span>Email</span>
            <div className="auth-input-wrap">
              <Mail size={18} className="auth-input-icon" />
              <input
                type="email"
                name="email"
                placeholder="Email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: "" }));
                  }
                }}
                className="auth-input"
                autoComplete="email"
                disabled={isSubmitting}
              />
            </div>
            </label>
            {fieldErrors.email && (
              <p className="auth-field-error">{fieldErrors.email}</p>
            )}

            <label className="auth-field">
              <span>Password</span>
            <div className="auth-input-wrap">
              <Lock size={18} className="auth-input-icon" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: "" }));
                  }
                }}
                className="auth-input"
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                disabled={isSubmitting}
                minLength={mode === "signin" ? 1 : 12}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="auth-icon-button"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            </label>
            {fieldErrors.password && (
              <p className="auth-field-error">{fieldErrors.password}</p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="auth-primary-button"
              aria-label={mode === "signin" ? "Sign in" : "Create account"}
            >
              {isSubmitting ? (
                <>
                  <span className="h-4 w-4 rounded-full border-2 border-[#031008] border-t-transparent animate-spin" />
                  {mode === "signin" ? "Signing in" : "Creating account"}
                </>
              ) : mode === "signin" ? (
                <>Enter Dare <ArrowRight size={19} aria-hidden="true" /></>
              ) : (
                <>Create my profile <ArrowRight size={19} aria-hidden="true" /></>
              )}
            </button>

            {mode === "signin" && onStartInvestorWalkthrough ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setInvestorWalkthroughSelected(true);
                  onStartInvestorWalkthrough();
                }}
                className="auth-investor-button"
                aria-pressed={investorWalkthroughSelected}
              >
                {investorWalkthroughSelected
                  ? "Opening investor walkthrough"
                  : "Open the guided investor walkthrough"}
              </button>
            ) : null}

            {onContinueAsGuest ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onContinueAsGuest}
                className="auth-secondary-button"
              >
                Peek around as guest
              </button>
            ) : null}
          </form>
        </main>
      </div>
    </div>
  );
}
