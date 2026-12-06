import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import jwtConfig, { jwtModuleOptions } from './jwt.config';

describe('jwt config', () => {
  const env = process.env;

  afterEach(() => {
    process.env = env;
  });

  it('should default to a 7-day expiry', () => {
    process.env = { ...env, JWT_EXPIRES_IN: undefined };

    expect(jwtConfig()).toMatchObject({ expiresIn: '7d' });
  });

  it('should sign tokens that carry the configured expiry and issuer', async () => {
    const configService = new ConfigService({
      jwt: { secret: 'test-secret', expiresIn: '1h' },
    });
    const jwtService = new JwtService(jwtModuleOptions(configService));

    const token = await jwtService.signAsync({ id: 'user-id' });
    const payload = await jwtService.verifyAsync(token);

    expect(payload.iss).toBe('Tictag');
    expect(payload.exp - payload.iat).toBe(60 * 60);
  });
});
