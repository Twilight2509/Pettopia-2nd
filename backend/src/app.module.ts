import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LocalBusModule } from './common/local-bus/local-bus.module';
import { PrometheusModule } from './common/prometheus/prometheus.module';
import { GatewayModule } from './gateway/gateway.module';
import { AuthModule } from './modules/auth/auth.module';
import { BillingModule } from './modules/billing/billing.module';
import { CommunicationModule } from './modules/communication/communication.module';
import { CustomerModule } from './modules/customer/customer.module';
import { HealthcareModule } from './modules/healthcare/healthcare.module';
import { PartnerModule } from './modules/partner/partner.module';
import { PetcareModule } from './modules/petcare/petcare.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LocalBusModule,
    PrometheusModule,
    GatewayModule,
    AuthModule,
    BillingModule,
    CommunicationModule,
    CustomerModule,
    HealthcareModule,
    PartnerModule,
    PetcareModule,
  ],
})
export class AppModule {}
