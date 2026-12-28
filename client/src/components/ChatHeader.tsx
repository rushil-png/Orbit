import type { FormEvent } from "react";
import { USERNAME_RULES } from "../constants";
import { ThemeToggle } from "./ThemeToggle";

type ChatHeaderProps = {
  username: string;
  email: string;
  isGuestSession: boolean;
  isResetPassword: boolean;
  isEditingUsername: boolean;
  newUsername: string;
  usernameError: string;
  isSavingUsername: boolean;
  onNewUsernameChange: (value: string) => void;
  onSaveUsername: (event: FormEvent<HTMLFormElement>) => void;
  onCancelEditing: () => void;
  onStartEditing: () => void;
  onRequestNewReset: () => void;
  onLogout: () => void;
};

export function ChatHeader({
  username,
  email,
  isGuestSession,
  isResetPassword,
  isEditingUsername,
  newUsername,
  usernameError,
  isSavingUsername,
  onNewUsernameChange,
  onSaveUsername,
  onCancelEditing,
  onStartEditing,
  onRequestNewReset,
  onLogout,
}: ChatHeaderProps) {
  // Identity controls stay with the header while account editing remains local to this component.
  return (
    <header className="chat-header">
      <div className="chat-brand">
        <div className="brand-icon">O</div>
        <span>Orbit</span>
      </div>

      <div className="chat-user">
        <span className="user-avatar">s
          {(username || email).charAt(0).toUpperCase() || "U"}
        </span>

        {isEditingUsername ? (
          <form className="username-form" onSubmit={onSaveUsername}>
            <input
              type="text"
              value={newUsername}
              onChange={(event) => onNewUsernameChange(event.target.value)}
              minLength={3}
              maxLength={20}
              pattern="[a-zA-Z0-9_]{3,20}"
              title={USERNAME_RULES}
              aria-label="New username"
              autoFocus
              required
            />
            <button type="submit" disabled={isSavingUsername}>
              {isSavingUsername ? "Saving..." : "Save"}
            </button>
            <button type="button" className="username-cancel" onClick={onCancelEditing}>
              Cancel
            </button>
          </form>
        ) : (
          <span className="user-identity">
            <strong className="user-name">@{username}</strong>
            <span className="user-email">
              {email || (isGuestSession ? "One-time guest · ends at logout or in 7 days" : "")}
            </span>
          </span>
        )}

        {!isEditingUsername && (
          <button className="logout-button" type="button" onClick={onStartEditing}>
            Edit username
          </button>
        )}

        {isResetPassword && (
          <button className="forgot-link back-link" type="button" onClick={onRequestNewReset}>
            Request a new reset link
          </button>
        )}

        <ThemeToggle />
        <button className="logout-button" type="button" onClick={onLogout}>Log out</button>
      </div>

      {usernameError && (
        <p className="auth-error username-error" role="alert">{usernameError}</p>
      )}
    </header>
  );
}
