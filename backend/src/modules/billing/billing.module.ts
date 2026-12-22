import { Module } from '@nestjs/common';
import { DB_CONNECTIONS } from 'src/common/database/database.constants';
import { mongoConnection } from 'src/common/database/database.utils';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PaymentModule } from './payment/payment.module';
import { SgStableDiffusionModule } from './AI_img/sg-stable-diffusion/sg-stable-diffusion.module';
import { StableDifusionIntegrationModule } from './AI_img/stable-difusion-integration/stable-difusion-integration.module';
import { GeminiModule } from './AI_req_res/gemini/gemini.module';

@Module({
  imports: [
    mongoConnection(DB_CONNECTIONS.billing, 'BILLING_DB_URI'),
    PaymentModule,
    SgStableDiffusionModule,
    StableDifusionIntegrationModule,
    GeminiModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class BillingModule {}
