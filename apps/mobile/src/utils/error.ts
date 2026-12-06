export const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again.';
export const NETWORK_ERROR_MESSAGE =
  'Cannot reach the server. Check your connection and try again.';

const firstMessage = (value: unknown): string | undefined => {
  if (typeof value === 'string') {
    return value || undefined;
  }

  if (Array.isArray(value)) {
    return firstMessage(value[0]);
  }

  if (value && typeof value === 'object') {
    // class-validator error: { property, constraints: { rule: message } }
    if ('constraints' in value) {
      return firstMessage(Object.values(Object(value.constraints)));
    }

    if ('message' in value) {
      return firstMessage(value.message);
    }
  }

  return undefined;
};

/**
 * Turns an RTK Query error (thrown by `.unwrap()`) into a message for the UI.
 * API errors use the envelope `{ success: false, data: { message } }`, where
 * `data` may also be a validation-error array.
 */
export function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'status' in error) {
    if (error.status === 'FETCH_ERROR') {
      return NETWORK_ERROR_MESSAGE;
    }

    if ('data' in error && error.data && typeof error.data === 'object') {
      const message = firstMessage(Object(error.data).data);

      if (message) {
        return message;
      }
    }
  }

  return DEFAULT_ERROR_MESSAGE;
}
