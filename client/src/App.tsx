import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import "./App.css";
import { AuthPage } from "./components/AuthPage";
import { ChatScreen } from "./components/ChatScreen";
import { API_URL, USERNAME_PATTERN, USERNAME_RULES } from "./constants";
import { useChatSocket } from "./hooks/useChatSocket";

export default function App() {
  // Authentication state controls both the visible form and the guest/session behavior.
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [isResetPassword, setIsResetPassword] = useState(
    () => new URLSearchParams(window.location.search).has("resetToken")
  );
  const [isGuestSession, setIsGuestSession] = useState(false);
  const [showChat, setShowChat] = useState(false);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [isSavingUsername, setIsSavingUsername] = useState(false);

  const chat = useChatSocket(showChat, username);
  // A registration with no email is a guest account rather than a normal user account.
  const isGuestSignup =
    !isLogin && !isForgotPassword && !isResetPassword && !email.trim();

  useEffect(() => {
    let active = true;
    // Reset-password pages must not replace the reset flow by restoring an existing session.
    if (new URLSearchParams(window.location.search).has("resetToken")) {
      return () => {
        active = false;
      };
    }

    fetch(`${API_URL}/api/auth/me`, { credentials: "include" })
      .then(async (response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active && data?.user?.username) {
          setEmail(data.user.email ?? "");
          setUsername(data.user.username ?? "");
          setIsGuestSession(data.user.guest === true);
          setShowChat(true);
        }
      })
      .catch(() => {
        // The user is not logged in, or the server is unavailable.
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError("");
    setAuthNotice("");

    // Password recovery is handled first because it uses a different API and field set.
    if (isForgotPassword) {
      setIsSubmitting(true);
      try {
        const response = await fetch(`${API_URL}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim().toLowerCase() }),
        });
        const data = await response.json();
        if (!response.ok) {
          setAuthError(data.error ?? "Couldn't request a password reset.");
          return;
        }
        setAuthNotice(data.message);
      } catch {
        setAuthError("Could not connect to the server. Make sure your backend is running.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Reset-password links carry their token in the URL instead of normal login fields.
    if (isResetPassword) {
      if (password !== confirmPassword) {
        setAuthError("Your passwords do not match.");
        return;
      }
      setIsSubmitting(true);
      try {
        const response = await fetch(`${API_URL}/api/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: new URLSearchParams(window.location.search).get("resetToken"),
            password,
            confirmPassword,
          }),
        });
        const data = await response.json();
        if (!response.ok) {
          setAuthError(data.error ?? "Couldn't reset your password.");
          return;
        }
        window.history.replaceState({}, "", window.location.pathname);
        setIsResetPassword(false);
        setPassword("");
        setConfirmPassword("");
        setAuthNotice(data.message);
      } catch {
        setAuthError("Could not connect to the server. Make sure your backend is running.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Normalize account input before sending it to the server.
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedUsername = username.trim();

    if (!isLogin && !USERNAME_PATTERN.test(trimmedUsername)) {
      setAuthError(USERNAME_RULES);
      return;
    }
    if (!isLogin && !isGuestSignup && password !== confirmPassword) {
      setAuthError("Your passwords do not match.");
      return;
    }
    if (!isGuestSignup && password.length < 8) {
      setAuthError("Your password must be at least 8 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = isLogin ? "login" : isGuestSignup ? "guest" : "register";
      const response = await fetch(`${API_URL}/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(
          isGuestSignup
            ? { username: trimmedUsername }
            : { username: trimmedUsername, email: normalizedEmail, password, confirmPassword }
        ),
      });
      const data = await response.json();
      if (!response.ok) {
        setAuthError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      if (isGuestSignup) {
        setEmail("");
        setUsername(data.user.username);
        setPassword("");
        setConfirmPassword("");
        setIsGuestSession(true);
        setShowChat(true);
        return;
      }
      if (!isLogin) {
        setEmail(normalizedEmail);
        setUsername("");
        setPassword("");
        setConfirmPassword("");
        setIsLogin(true);
        setIsGuestSession(false);
        setAuthNotice(data.message ?? "Check your email for your verification link.");
        return;
      }

      setEmail(data.user.email);
      setUsername(data.user.username ?? "");
      setIsGuestSession(false);
      setPassword("");
      setConfirmPassword("");
      setShowChat(true);
    } catch {
      setAuthError("Could not connect to the server. Make sure your backend is running.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function logout() {
    const socket = chat.socketRef.current;
    // Notify the server before logging out so other users can update presence promptly.
    if (socket?.connected) {
      await new Promise<void>((resolve) => {
        const timeout = window.setTimeout(resolve, 1000);
        socket.emit("logging-out", () => {
          window.clearTimeout(timeout);
          resolve();
        });
      });
    }
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      setAuthError("Could not contact the server to log out.");
    }

    setShowChat(false);
    setIsGuestSession(false);
    setUsername("");
    setPassword("");
    setConfirmPassword("");
    setIsEditingUsername(false);
    setUsernameError("");
    setAuthError("");
    setAuthNotice("");
    chat.resetChat();
  }

  function switchAuthMode() {
    setIsLogin((previous) => !previous);
    setIsForgotPassword(false);
    setIsResetPassword(false);
    setUsername("");
    setPassword("");
    setConfirmPassword("");
    setAuthError("");
    setAuthNotice("");
  }

  function startEditingUsername() {
    setNewUsername(username);
    setUsernameError("");
    setIsEditingUsername(true);
  }

  async function saveUsername(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUsernameError("");
    const trimmed = newUsername.trim();
    if (!USERNAME_PATTERN.test(trimmed)) {
      setUsernameError(USERNAME_RULES);
      return;
    }
    if (trimmed === username) {
      setIsEditingUsername(false);
      return;
    }
    setIsSavingUsername(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/username`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: trimmed }),
      });
      const data = await response.json();
      if (!response.ok) {
        setUsernameError(data.error ?? "Couldn't update your username.");
        return;
      }
      setUsername(data.user.username);
      setIsEditingUsername(false);
    } catch {
      setUsernameError("Could not connect to the server.");
    } finally {
      setIsSavingUsername(false);
    }
  }

  function requestNewReset() {
    window.history.replaceState({}, "", window.location.pathname);
    setIsResetPassword(false);
    setIsForgotPassword(true);
    setPassword("");
    setConfirmPassword("");
    setAuthError("");
    setAuthNotice("");
  }

  if (showChat) {
    return (
      <ChatScreen
        chat={chat}
        username={username}
        email={email}
        isGuestSession={isGuestSession}
        isResetPassword={isResetPassword}
        isEditingUsername={isEditingUsername}
        newUsername={newUsername}
        usernameError={usernameError}
        isSavingUsername={isSavingUsername}
        onNewUsernameChange={setNewUsername}
        onSaveUsername={saveUsername}
        onCancelEditingUsername={() => {
          setIsEditingUsername(false);
          setUsernameError("");
        }}
        onStartEditingUsername={startEditingUsername}
        onRequestNewReset={requestNewReset}
        onLogout={logout}
      />
    );
  }

  return (
<<<<<<< HEAD
    <main className="auth-page">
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

        <form onSubmit={handleSubmit}>
          {!isLogin && !isForgotPassword && !isResetPassword && (
            <>
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                placeholder="your_username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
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
                onChange={(event) => setEmail(event.target.value)}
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
                placeholder={
                  isResetPassword ? "Enter a new password" : "Enter your password"
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={
                  isLogin && !isResetPassword
                    ? "current-password"
                    : "new-password"
                }
                minLength={8}
                maxLength={72}
                required
              />
            </>
          )}

          {(!isLogin || isResetPassword) &&
            !isForgotPassword &&
            !isGuestSignup && (
            <>
              <label htmlFor="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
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

          {authError && (
            <p className="auth-error" role="alert">
              {authError}
            </p>
          )}

          {authNotice && (
            <p className="auth-notice" role="status">
              {authNotice}
            </p>
          )}

          {isLogin && !isForgotPassword && !isResetPassword && (
            <button
              className="forgot-link"
              type="button"
              onClick={() => {
                setIsForgotPassword(true);
                setAuthError("");
                setAuthNotice("");
                setPassword("");
                setConfirmPassword("");
              }}
            >
              Forgot password?
            </button>
          )}

          {isForgotPassword && (
            <button
              className="forgot-link back-link"
              type="button"
              onClick={() => {
                setIsForgotPassword(false);
                setAuthError("");
                setAuthNotice("");
              }}
            >
              Back to log in
            </button>
          )}

          <button
            className="submit-button"
            type="submit"
            disabled={isSubmitting}
          >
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
            <span>
              {isLogin ? "Don't have an account?" : "Already have an account?"}
            </span>
            <button type="button" onClick={switchAuthMode}>
              {isLogin ? "Sign up" : "Log in"}
            </button>
          </div>
        )}

        <p className="auth-footer">Orbit · A place to connect and chat.</p>
      </section>
    </main>
=======
    <AuthPage
      isLogin={isLogin}
      isForgotPassword={isForgotPassword}
      isResetPassword={isResetPassword}
      isGuestSignup={isGuestSignup}
      username={username}
      email={email}
      password={password}
      confirmPassword={confirmPassword}
      authError={authError}
      authNotice={authNotice}
      isSubmitting={isSubmitting}
      onUsernameChange={setUsername}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onConfirmPasswordChange={setConfirmPassword}
      onSubmit={handleSubmit}
      onSwitchAuthMode={switchAuthMode}
      onForgotPassword={() => {
        setIsForgotPassword(true);
        setAuthError("");
        setAuthNotice("");
        setPassword("");
        setConfirmPassword("");
      }}
      onBackToLogin={() => {
        setIsForgotPassword(false);
        setAuthError("");
        setAuthNotice("");
      }}
    />
>>>>>>> e3c29fd (making the code more readable)
  );
}
