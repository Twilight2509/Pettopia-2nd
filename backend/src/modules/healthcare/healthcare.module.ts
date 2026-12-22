import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTIONS } from 'src/common/database/database.constants';
import { mongoConnection } from 'src/common/database/database.utils';
import { AppointmentController } from './controllers/appointment.controller';
import { AppointmentService } from './services/appointment.service';
import { AppointmentSchedulerService } from './services/appointment-scheduler.service';
import { AppointmentNotificationService } from './services/appointment-notification.service';
import { AppointmentRepository } from './repositories/appointment.repositories';
import { RatingRepository } from './repositories/rating.repositories';
import { Appointment, AppointmentSchema } from './schemas/appoinment.schema';
import {
  MedicalRecord,
  MedicalRecordSchema,
} from './schemas/medical_record.schema';
import { Medication, MedicationSchema } from './schemas/preciption.schema';
import { Vet_Schedule, VetScheduleSchema } from './schemas/vet_schedule.schema';
import { ClinicRating, ClinicRatingSchema } from './schemas/rating.schema';

@Module({
  imports: [
    mongoConnection(DB_CONNECTIONS.healthcare, 'HEALTHCARE_DB_URI'),
    MongooseModule.forFeature(
      [
        { name: Appointment.name, schema: AppointmentSchema },
        { name: MedicalRecord.name, schema: MedicalRecordSchema },
        { name: Medication.name, schema: MedicationSchema },
        { name: Vet_Schedule.name, schema: VetScheduleSchema },
        { name: ClinicRating.name, schema: ClinicRatingSchema },
      ],
      DB_CONNECTIONS.healthcare,
    ),
  ],
  controllers: [AppointmentController],
  providers: [
    AppointmentService,
    AppointmentSchedulerService,
    AppointmentNotificationService,
    AppointmentRepository,
    RatingRepository,
  ],
})
export class HealthcareModule {}
