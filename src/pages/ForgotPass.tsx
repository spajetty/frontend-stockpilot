import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Alert, Button, Input, Logo, Modal, ProgressSteps } from "../components";
import { useAuth } from "../auth/AuthContext";
import { authApi } from "../api/authApi";

const STEPS = ["Email", "Verify code", "New password"];
const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

const emailSchema = z.string().trim().min(1, "Enter your email address.").email("Enter a valid email address.");

export default function ForgotPass() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);

  // Step 1
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string>();

  // Step 2
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string>();
  const [cooldown, setCooldown] = useState(0);
  const [resetToken, setResetToken] = useState("");

  // Step 3
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordError, setPasswordError] = useState<string>();
  const [confirmError, setConfirmError] = useState<string>();

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Resend countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // After success: show the modal briefly, then go to login
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => navigate("/login", { replace: true }), 3000);
    return () => clearTimeout(t);
  }, [done, navigate]);

  if (user) return <Navigate to="/" replace />;

  const rules = [
    { ok: password.length >= 8, label: "At least 8 characters" },
    { ok: /[A-Za-z]/.test(password), label: "Contains a letter" },
    { ok: /\d/.test(password), label: "Contains a number" },
    { ok: password.length > 0 && password === confirm, label: "Both passwords match" },
  ];

  const sendCode = async () => {
    setFormError(null);
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0].message);
      return;
    }
    setEmailError(undefined);
    setSubmitting(true);
    try {
      await authApi.forgotPassword(parsed.data);
      setOtp("");
      setOtpError(undefined);
      setCooldown(RESEND_SECONDS);
      setStep(1);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const resendCode = async () => {
    if (cooldown > 0 || submitting) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      setOtp("");
      setOtpError(undefined);
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Couldn't resend the code. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const verifyCode = async () => {
    setFormError(null);
    if (otp.length !== OTP_LENGTH) {
      setOtpError(`Enter the ${OTP_LENGTH}-digit code.`);
      return;
    }
    setOtpError(undefined);
    setSubmitting(true);
    try {
      const res = await authApi.verifyResetOtp(email.trim(), otp);
      setResetToken(res.resetToken);
      setStep(2);
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Invalid or expired code.");
    } finally {
      setSubmitting(false);
    }
  };

  const finish = async () => {
    setFormError(null);
    setPasswordError(undefined);
    setConfirmError(undefined);

    if (!rules[0].ok || !rules[1].ok || !rules[2].ok) {
      setPasswordError("Your password doesn't meet the requirements below.");
      return;
    }
    if (!rules[3].ok) {
      setConfirmError("Passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword(resetToken, password);
      setDone(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const heading = ["Forgot your password?", "Check your email", "Choose a new password"][step];
  const subtext = [
    "Enter the email address for your account and we'll send you a verification code.",
    `We sent a ${OTP_LENGTH}-digit code to ${email.trim()}. It expires in 10 minutes.`,
    "Set a password only you know. You'll use it the next time you sign in.",
  ][step];

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-xl">
        <Logo />

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <ProgressSteps steps={STEPS} current={step} />

          <div className="mt-8">
            <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
            <p className="mt-1 text-sm text-slate-500">{subtext}</p>
          </div>

          <div className="mt-6 space-y-5">
            {formError && <Alert variant="error">{formError}</Alert>}

            {step === 0 && (
              <Input
                label="Email address"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(v) => { setEmail(v); setEmailError(undefined); }}
                error={emailError}
                placeholder="Enter your email address"
              />
            )}

            {step === 1 && (
              <>
                <Input
                  label="Verification code"
                  required
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(v) => { setOtp(v.replace(/\D/g, "").slice(0, OTP_LENGTH)); setOtpError(undefined); }}
                  error={otpError}
                  placeholder={"0".repeat(OTP_LENGTH)}
                />
                <p className="text-sm text-slate-500">
                  Didn't get it?{" "}
                  {cooldown > 0 ? (
                    <span>Resend in {cooldown}s</span>
                  ) : (
                    <button type="button" onClick={resendCode} disabled={submitting} className="font-medium text-brand hover:underline">
                      Resend code
                    </button>
                  )}
                </p>
              </>
            )}

            {step === 2 && (
              <>
                <Input
                  label="New password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(v) => { setPassword(v); setPasswordError(undefined); }}
                  error={passwordError}
                />
                <Input
                  label="Confirm new password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(v) => { setConfirm(v); setConfirmError(undefined); }}
                  error={confirmError}
                />
                <ul className="space-y-1.5 text-sm" aria-label="Password requirements">
                  {rules.map((r) => (
                    <li key={r.label} className={r.ok ? "text-emerald-700" : "text-slate-500"}>
                      <i className={r.ok ? "ri-checkbox-circle-fill" : "ri-checkbox-blank-circle-line"} aria-hidden="true" />{" "}
                      {r.label}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="mt-8 flex items-center justify-between gap-3">
            {step === 0 ? (
              <Link to="/login" className="text-sm font-medium text-brand hover:underline">
                Back to sign in
              </Link>
            ) : (
              <Button
                variant="back"
                fullWidth={false}
                disabled={submitting}
                onClick={() => { setFormError(null); setStep(step - 1); }}
              >
                Back
              </Button>
            )}

            {step === 0 && (
              <Button variant="next" iconPosition="right" fullWidth={false} loading={submitting} loadingText="Sending…" onClick={sendCode}>
                Send code
              </Button>
            )}
            {step === 1 && (
              <Button variant="next" iconPosition="right" fullWidth={false} loading={submitting} loadingText="Verifying…" onClick={verifyCode}>
                Verify
              </Button>
            )}
            {step === 2 && (
              <Button variant="submit" fullWidth={false} loading={submitting} loadingText="Saving…" onClick={finish}>
                Reset password
              </Button>
            )}
          </div>
        </div>
      </div>

      <Modal open={done} labelledBy="reset-done-title">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-100 text-3xl text-emerald-600">
          <i className="ri-check-line" aria-hidden="true" />
        </div>
        <h2 id="reset-done-title" className="mt-5 text-2xl font-semibold">Password updated</h2>
        <p className="mt-2 text-slate-600">You can now sign in with your new password.</p>
        <p className="mt-5 flex items-center justify-center gap-2 text-sm text-slate-500">
          <i className="ri-loader-4-line animate-spin" aria-hidden="true" /> Redirecting…
        </p>
      </Modal>
    </div>
  );
}