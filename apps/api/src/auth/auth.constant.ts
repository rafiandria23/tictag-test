import type { ThrottlerModuleOptions } from '@nestjs/throttler';

export enum PasswordLength {
  Min = 6,
}

export enum AuthMetadataKey {
  Public = 'auth_public',
}

// Sign-up and sign-in requests allowed per client IP in each window.
export enum AuthThrottle {
  Ttl = 60_000,
  Limit = 10,
}

export const AUTH_THROTTLER_OPTIONS: ThrottlerModuleOptions = {
  throttlers: [{ ttl: AuthThrottle.Ttl, limit: AuthThrottle.Limit }],
  errorMessage: 'Too many attempts! Please try again later.',
};
