import { SignInValidationSchema, SignUpValidationSchema } from './auth';

const messages = (result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) =>
  Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [
      issue.path.join('.'),
      issue.message,
    ]),
  );

describe('SignUpValidationSchema', () => {
  const valid = {
    first_name: '  Jane ',
    last_name: ' Doe ',
    email: ' Jane@Example.COM ',
    password: 'secret1',
  };

  it('should trim names and normalise the email', () => {
    expect(SignUpValidationSchema.parse(valid)).toEqual({
      first_name: 'Jane',
      last_name: 'Doe',
      email: 'jane@example.com',
      password: 'secret1',
    });
  });

  it('should allow last_name to be omitted', () => {
    const { last_name, ...rest } = valid;

    expect(last_name).toBeDefined();
    expect(SignUpValidationSchema.safeParse(rest).success).toBe(true);
  });

  it('should report missing fields as empty', () => {
    expect(messages(SignUpValidationSchema.safeParse({}))).toEqual({
      first_name: 'First name must not be empty!',
      email: 'Email must not be empty!',
      password: 'Password must not be empty!',
    });
  });

  it('should report wrongly typed fields as invalid', () => {
    expect(
      messages(
        SignUpValidationSchema.safeParse({
          first_name: 1,
          email: 2,
          password: 3,
        }),
      ),
    ).toEqual({
      first_name: 'First name is invalid!',
      email: 'Email is invalid!',
      password: 'Password is invalid!',
    });
  });

  it('should enforce the API rules: blank first name, bad email, short password', () => {
    expect(
      messages(
        SignUpValidationSchema.safeParse({
          first_name: '   ',
          email: 'not-an-email',
          password: '12345',
        }),
      ),
    ).toEqual({
      first_name: 'First name must not be empty!',
      email: 'Email is invalid!',
      password: 'Password must have at least 6 characters!',
    });
  });
});

describe('SignInValidationSchema', () => {
  it('should only keep email and password', () => {
    expect(
      SignInValidationSchema.parse({
        first_name: 'Jane',
        email: 'jane@example.com',
        password: 'secret1',
      }),
    ).toEqual({ email: 'jane@example.com', password: 'secret1' });
  });

  it('should not require first_name', () => {
    expect(messages(SignInValidationSchema.safeParse({}))).toEqual({
      email: 'Email must not be empty!',
      password: 'Password must not be empty!',
    });
  });
});
