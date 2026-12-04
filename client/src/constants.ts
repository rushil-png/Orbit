// API_URL is configurable for deployments but defaults to the backend port on the current host.
export const API_URL =
  import.meta.env.VITE_API_URL ??
  `${window.location.protocol}//${window.location.hostname}:3000`;

export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

export const USERNAME_RULES =
  "Username must be 3–20 characters: letters, numbers, and underscores only.";

export const MESSAGE_TIME_FORMATTER = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});
