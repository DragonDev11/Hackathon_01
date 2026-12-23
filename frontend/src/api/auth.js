const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export class AuthError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "AuthError";
    this.code = code; // 'INVALID_CREDENTIALS' | 'ACCOUNT_DISABLED' | 'SESSION_EXPIRED' | 'NETWORK_ERROR'
  }
}

export async function loginRequest({ identifier, password }) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identifier: identifier.trim(),
        password,
      }),
    });
  } catch {
    throw new AuthError(
      "NETWORK_ERROR",
      "Unable to reach the server. Please check your connection and try again.",
    );
  }

  if (response.status === 401) {
    // Deliberately generic: never reveal whether username/email or password failed
    throw new AuthError(
      "INVALID_CREDENTIALS",
      "Invalid username/email or password. Please try again.",
    );
  }

  if (response.status === 403) {
    throw new AuthError(
      "ACCOUNT_DISABLED",
      "This teacher account is currently unavailable or disabled. Contact your administrator.",
    );
  }

  if (!response.ok) {
    throw new AuthError(
      "NETWORK_ERROR",
      "A server error occurred while signing in. Please try again in a moment.",
    );
  }

  return response.json(); // { access_token, token_type, teacher: { id, username, full_name, subject } }
}

export async function verifySessionRequest(token) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new AuthError("NETWORK_ERROR", "Unable to verify session.");
  }

  if (response.status === 401) {
    throw new AuthError(
      "SESSION_EXPIRED",
      "Your session has expired. Please sign in again.",
    );
  }

  if (!response.ok) {
    throw new AuthError("NETWORK_ERROR", "Unable to verify session.");
  }

  return response.json();
}
