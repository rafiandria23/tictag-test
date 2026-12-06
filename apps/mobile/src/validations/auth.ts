import zod from 'zod';

export const SignUpValidationSchema = zod.object({
  first_name: zod
    .string({
      error: (issue) =>
        issue.input === undefined
          ? 'First name must not be empty!'
          : 'First name is invalid!',
    })
    .trim()

    .min(2, 'First name must not be empty!'),
  last_name: zod.string().trim().optional(),
  email: zod
    .string({
      error: (issue) =>
        issue.input === undefined
          ? 'Email must not be empty!'
          : 'Email is invalid!',
    })
    .trim()
    .toLowerCase()
    .email('Email is invalid!'),
  password: zod
    .string({
      error: (issue) =>
        issue.input === undefined
          ? 'Password must not be empty!'
          : 'Password is invalid!',
    })
    .min(6, 'Password must have at least 6 characters!'),
});

export const SignInValidationSchema = SignUpValidationSchema.pick({
  email: true,
  password: true,
});
