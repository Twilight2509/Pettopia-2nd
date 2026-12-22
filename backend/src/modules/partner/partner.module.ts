import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTIONS } from 'src/common/database/database.constants';
import { mongoConnection } from 'src/common/database/database.utils';
import { ClinicController } from './controllers/clinic/clinic.controller';
import { ShiftController } from './controllers/clinic/shift.controller';
import { ServiceController } from './controllers/clinic/service.controller';
import { ClinicInvitationController } from './controllers/clinic/invitation.controller';
import { VetController } from './controllers/vet/vet.controller';
import { ClinicService } from './services/clinic/clinic.service';
import { ShiftService } from './services/clinic/shift.service';
import { ServiceService } from './services/clinic/service.service';
import { ClinicInvitationService } from './services/clinic/clinic-invitation.service';
import { VetService } from './services/vet/vet.service';
import { ClinicsRepository } from './repositories/clinic/clinic.repositories';
import { ServiceRepository } from './repositories/clinic/service.repositories';
import { ShiftRepository } from './repositories/clinic/shift.repositories';
import { ClinicInvitationRepository } from './repositories/clinic/clinic-invitation.repository';
import { VetRepository } from './repositories/vet/vet.repositories';
import {
  Clinic_Register,
  ClinicRegisterSchema,
} from './schemas/clinic/clinic-register.schema';
import { Clinic, ClinicSchema } from './schemas/clinic/clinic.schema';
import { Service, ServiceSchema } from './schemas/clinic/service.schema';
import {
  Shift,
  ShiftSchema,
} from './schemas/clinic/clinic_shift_setting.schema';
import {
  ClinicInvitation,
  ClinicInvitationSchema,
} from './schemas/clinic/clinic-invitation.schema';
import {
  Vet_Register,
  VetRegisterSchema,
} from './schemas/vet/vet-register.schema';
import { Vet, VetSchema } from './schemas/vet/vet.schema';

@Module({
  imports: [
    mongoConnection(DB_CONNECTIONS.partner, 'PARTNER_DB_URI'),
    MongooseModule.forFeature(
      [
        { name: Clinic_Register.name, schema: ClinicRegisterSchema },
        { name: Clinic.name, schema: ClinicSchema },
        { name: Vet_Register.name, schema: VetRegisterSchema },
        { name: Service.name, schema: ServiceSchema },
        { name: Vet.name, schema: VetSchema },
        { name: Shift.name, schema: ShiftSchema },
        { name: ClinicInvitation.name, schema: ClinicInvitationSchema },
      ],
      DB_CONNECTIONS.partner,
    ),
  ],
  controllers: [
    ClinicController,
    VetController,
    ShiftController,
    ServiceController,
    ClinicInvitationController,
  ],
  providers: [
    ClinicService,
    ClinicsRepository,
    VetRepository,
    VetService,
    ServiceRepository,
    ShiftRepository,
    ShiftService,
    ServiceService,
    ClinicInvitationRepository,
    ClinicInvitationService,
  ],
})
export class PartnerModule {}
