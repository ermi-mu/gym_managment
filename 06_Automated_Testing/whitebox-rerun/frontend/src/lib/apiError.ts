import axios from 'axios';

/**
 * Error thrown by the API layer with the HTTP status attached, so callers
 * (and getErrorMessage) can distinguish auth failures from server errors.
 */
export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Window event dispatched exactly once when a 401 reveals an expired session. */
export const SESSION_EXPIRED_EVENT = 'fitops:session-expired';

let sessionExpiredNotified = false;

function notifySessionExpired() {
  if (sessionExpiredNotified) return;
  sessionExpiredNotified = true;
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

/** Call after a successful login so a future expiry can notify again. */
export function resetSessionExpiredFlag() {
  sessionExpiredNotified = false;
}

/** Login endpoints return 401 for wrong credentials — that is not an expired session. */
function isAuthEndpoint(url: string | undefined): boolean {
  return !!url && /\/api\/auth\/(member\/)?login/.test(url);
}

/**
 * Report a 401 from any API call. Ignored when no session exists (e.g. a
 * wrong-password login attempt) so we never toast "session expired" at the
 * login screen.
 */
export function reportUnauthorized(url?: string) {
  if (isAuthEndpoint(url)) return;
  if (!localStorage.getItem('fitops.accessToken')) return;
  notifySessionExpired();
}

const NETWORK_MESSAGE = "Can't reach the server. Check your internet connection and try again.";
const SESSION_MESSAGE = 'Your session has expired. Please sign in again.';
const SERVER_MESSAGE = 'Something went wrong on our side. Please try again.';

/**
 * Translate any thrown value into a message a gym member or staffer can act
 * on. Backend `message` strings are already human-written, so they pass
 * through; transport-level noise ("Failed to fetch", "Request failed with
 * status code 500") is replaced.
 */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiError) {
    // The auth middleware's expired/invalid-token body is exactly 'Unauthorized';
    // other 401s (e.g. wrong login credentials) carry their own useful message.
    if (error.status === 401 && (!error.message || error.message === 'Unauthorized')) return SESSION_MESSAGE;
    if (error.status !== undefined && error.status >= 500) return SERVER_MESSAGE;
    return error.message || fallback;
  }

  if (axios.isAxiosError(error)) {
    if (!error.response) return NETWORK_MESSAGE;
    const serverMessage = (error.response.data as { message?: string } | undefined)?.message;
    if (error.response.status === 401 && (!serverMessage || serverMessage === 'Unauthorized')) return SESSION_MESSAGE;
    if (error.response.status >= 500) return SERVER_MESSAGE;
    return serverMessage || fallback;
  }

  if (error instanceof TypeError && /fetch|network/i.test(error.message)) {
    return NETWORK_MESSAGE;
  }

  if (error instanceof Error && error.message) {
    if (error.message === 'Failed to fetch' || error.message === 'Load failed') return NETWORK_MESSAGE;
    if (error.message === 'Internal server error') return SERVER_MESSAGE;
    if (error.message === 'Unauthorized') return SESSION_MESSAGE;
    return error.message;
  }

  return fallback;
}

/**
 * Global axios interceptor: every api/ module uses the global axios instance,
 * so registering here (imported once from main.tsx) covers them all. Unwraps
 * the backend's { message } body into an ApiError and flags expired sessions.
 */
export function installApiErrorInterceptor() {
  axios.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        reportUnauthorized(error.config?.url);
      }
      return Promise.reject(error);
    }
  );
}
