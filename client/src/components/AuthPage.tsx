import type { FormEvent } from "react";
import { USERNAME_RULES } from "../constants";
import { ThemeToggle } from "./ThemeToggle";

type AuthPageProps = {
  isLogin: boolean;
  isForgotPassword: boolean;
  isResetPassword: boolean;
  isGuestSignup: boolean;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  authError: string;
  authNotice: string;
  isSubmitting: boolean;
  onUsernameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSwitchAuthMode: () => void;
  onForgotPassword: () => void;
  onBackToLogin: () => void;
};

export function AuthPage({
  isLogin,
  isForgotPassword,
  isResetPassword,
  isGuestSignup,
  username,
  email,
  password,
  confirmPassword,
  authError,
  authNotice,
  isSubmitting,
  onUsernameChange,
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onSubmit,
  onSwitchAuthMode,
  onForgotPassword,
  onBackToLogin,
}: AuthPageProps) {
  // One form adapts its fields and actions to login, registration, guest, and reset modes.
  return (
    <main className="auth-page">

    <div className ="auth-theme-toggle">
      <ThemeToggle />
    </div>

      <section className="auth-card">

        <div className="auth-brand">
          <div className="brand-icon">O</div>
          <span>Orbit</span>
        </div>

        <div className="auth-heading">
          <h1>
            {isForgotPassword
              ? "Forgot password?"
              : isResetPassword
                ? "Choose a new password"
                : isLogin
                  ? "Welcome back"
                  : "Create your account"}
          </h1>
          <p>
            {isForgotPassword
              ? "Enter your email and we'll send you a password reset link."
              : isResetPassword
                ? "Choose a new password for your Orbit account."
                : isLogin
                  ? "Log in to continue your conversations."
                  : isGuestSignup
                    ? "Leave email blank to start a one-time guest session."
                    : "Join Orbit and start connecting."}
          </p>
        </div>

        <form onSubmit={onSubmit}>
          {!isLogin && !isForgotPassword && !isResetPassword && (
            <>
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                placeholder="your_username"
                value={username}
                onChange={(event) => onUsernameChange(event.target.value)}
                autoComplete="username"
                minLength={3}
                maxLength={20}
                pattern="[a-zA-Z0-9_]{3,20}"
                title={USERNAME_RULES}
                required
              />
            </>
          )}

          {!isResetPassword && (
            <>
              <label htmlFor="email">
                Email address{!isLogin && !isForgotPassword ? " (optional)" : ""}
              </label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                autoComplete="email"
                maxLength={254}
                required={!isGuestSignup && (isLogin || isForgotPassword)}
              />
            </>
          )}

          {!isForgotPassword && !isGuestSignup && (
            <>
              <label htmlFor="password">
                {isResetPassword ? "New password" : "Password"}
              </label>
              <input
                id="password"
                type="password"
                placeholder={isResetPassword ? "Enter a new password" : "Enter your password"}
                value={password}
                onChange={(event) => onPasswordChange(event.target.value)}
                autoComplete={isLogin && !isResetPassword ? "current-password" : "new-password"}
                minLength={8}
                maxLength={72}
                required
              />
            </>
          )}

          {(!isLogin || isResetPassword) && !isForgotPassword && !isGuestSignup && (
            <>
              <label htmlFor="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(event) => onConfirmPasswordChange(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
              />
            </>
          )}

          {isGuestSignup && (
            <p className="guest-notice">
              Without an email, this is a one-time guest session. It ends when
              you log out or after 7 days, and it cannot be recovered.
            </p>
          )}

          {authError && <p className="auth-error" role="alert">{authError}</p>}
          {authNotice && <p className="auth-notice" role="status">{authNotice}</p>}

          {isLogin && !isForgotPassword && !isResetPassword && (
            <button className="forgot-link" type="button" onClick={onForgotPassword}>
              Forgot password?
            </button>
          )}

          {isForgotPassword && (
            <button className="forgot-link back-link" type="button" onClick={onBackToLogin}>
              Back to log in
            </button>
          )}

          <button className="submit-button" type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Please wait..."
              : isForgotPassword
                ? "Send reset link"
                : isResetPassword
                  ? "Reset password"
                  : isGuestSignup
                    ? "Continue as guest"
                    : isLogin
                      ? "Log in"
                      : "Create account"}
          </button>
        </form>

        {!isForgotPassword && !isResetPassword && (
          <div className="auth-switch">
            <span>{isLogin ? "Don't have an account?" : "Already have an account?"}</span>
            <button type="button" onClick={onSwitchAuthMode}>
              {isLogin ? "Sign up" : "Log in"}
            </button>
          </div>
        )}

        <p className="auth-footer">Orbit · A place to connect and chat.</p>

      </section>

    </main>
    
  );
}
