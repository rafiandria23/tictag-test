import _ from 'lodash';
import { registerAs, ConfigService } from '@nestjs/config';
import { JwtModuleOptions, JwtSignOptions } from '@nestjs/jwt';

export default registerAs('jwt', () => ({
  secret: _.defaultTo(process.env.JWT_SECRET, 'tictag'),
  // Any jsonwebtoken duration: '30m', '1h', '7d', or seconds.
  expiresIn: _.defaultTo(process.env.JWT_EXPIRES_IN, '7d'),
}));

export const jwtModuleOptions = (
  configService: ConfigService,
): JwtModuleOptions => ({
  secret: configService.get<string>('jwt.secret'),
  signOptions: {
    issuer: 'Tictag',
    expiresIn: configService.get<string>(
      'jwt.expiresIn',
    ) as JwtSignOptions['expiresIn'],
  },
});
