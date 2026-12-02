export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export async function readErrorMessage(response, fallback) {
  try {
    const body = await response.json();
    const message = body?.message;

    if (Array.isArray(message)) {
      return message.join(' ');
    }

    if (typeof message === 'string' && message.length > 0) {
      return message;
    }
  } catch {
    // The response did not contain JSON; fall through to the friendly fallback.
  }

  return fallback;
}
