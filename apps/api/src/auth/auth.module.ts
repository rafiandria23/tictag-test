import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import bcrypt from 'bcrypt';

import { CommonModule } from '../common/common.module';
import { UserModule } from '../user/user.module';

import {
  UserPassword,
  UserPasswordSchema,
} from './schemas/user-password.schema';
import { AUTH_THROTTLER_OPTIONS } from './auth.constant';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

@Module({
  imports: [
    MongooseModule.forFeatureAsync([
      {
        name: UserPassword.name,
        useFactory: () => {
          const schema = UserPasswordSchema;

          schema.pre('save', async function () {
            if (this.hash) {
              this.hash = await bcrypt.hash(this.hash, 10);
            }
          });

          return schema;
        },
      },
    ]),
    // In-memory counters: fine for one API process; share them (e.g. Redis storage) before running several.
    ThrottlerModule.forRoot(AUTH_THROTTLER_OPTIONS),
    CommonModule,
    UserModule,
  ],
  providers: [AuthService],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
