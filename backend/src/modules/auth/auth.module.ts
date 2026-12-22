import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTIONS } from 'src/common/database/database.constants';
import { mongoConnection } from 'src/common/database/database.utils';
import { AuthController } from './controllers/auth.controller';
import { InviteController } from './controllers/invite.controller';
import { CloudinaryController } from './controllers/cloudinary.controller';
import { MailController } from './controllers/mail.controller';
import { AuthService } from './services/auth.service';
import { InviteService } from './services/invite.service';
import { CloudinaryService } from './services/cloudinary.service';
import { MailService } from './services/mail.services';
import { MailTemplateService } from './services/mail.template.service';
import { OtpService } from './services/otp.service';
import { VetInviteRepository } from './repositories/invite.repositories';
import { OtpRepository } from './repositories/otp.repositories';
import { Mail, MailSchema } from './schemas/mail.schema';
import { Otp, OtpSchema } from './schemas/otp.schema';
import {
  VetInviteToken,
  VetInviteTokenSchema,
} from './schemas/vet.inviteToken';

@Module({
  imports: [
    mongoConnection(DB_CONNECTIONS.auth, 'AUTH_DB_URI'),
    MongooseModule.forFeature(
      [
        { name: Mail.name, schema: MailSchema },
        { name: VetInviteToken.name, schema: VetInviteTokenSchema },
        { name: Otp.name, schema: OtpSchema },
      ],
      DB_CONNECTIONS.auth,
    ),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '1d' },
      }),
    }),
  ],
  controllers: [
    AuthController,
    InviteController,
    CloudinaryController,
    MailController,
  ],
  providers: [
    AuthService,
    InviteService,
    MailService,
    VetInviteRepository,
    OtpRepository,
    OtpService,
    CloudinaryService,
    MailTemplateService,
  ],
})
export class AuthModule {}
