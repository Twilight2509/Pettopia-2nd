import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { lastValueFrom, timeout } from 'rxjs';
import { Appointment } from '../schemas/appoinment.schema';
import {
  APPOINTMENT_RPC_TIMEOUT_MS,
  APPOINTMENT_SHIFT_LABELS,
} from 'src/modules/healthcare/common/appointment.constants';
import {
  AppointmentMailDetails,
  ClinicMailAddress,
} from 'src/modules/healthcare/common/appointment.models';

/** Gửi email liên quan đến lịch hẹn qua auth-service (fire-and-forget) */
@Injectable()
export class AppointmentNotificationService {
  private readonly logger = new Logger(AppointmentNotificationService.name);

  constructor(
    @Inject('PARTNER_SERVICE') private readonly partnerService: ClientProxy,
    @Inject('CUSTOMER_SERVICE') private readonly customerService: ClientProxy,
    @Inject('AUTH_SERVICE') private readonly authService: ClientProxy,
  ) {}

  async notify(
    cmd: string,
    appointment: Appointment,
    extra: Record<string, string> = {},
  ): Promise<boolean> {
    try {
      const details = await this.buildDetails(appointment);
      if (!details) return false;

      const { email, ...appointmentDetails } = details;
      this.authService.emit(
        { cmd },
        { email, appointmentDetails: { ...appointmentDetails, ...extra } },
      );
      return true;
    } catch (error) {
      this.logger.warn(
        `Không gửi được email ${cmd} cho lịch ${appointment.id}: ${(error as Error).message}`,
      );
      return false;
    }
  }

  private async buildDetails(
    appointment: Appointment,
  ): Promise<AppointmentMailDetails | null> {
    const [user, clinicRes, services] = await Promise.all([
      this.request(this.customerService, 'getUserById', { id: appointment.user_id }),
      this.request(this.partnerService, 'getClinicById', { id: appointment.clinic_id }),
      appointment.service_ids?.length
        ? this.request(this.partnerService, 'validateClinicServices', {
            clinic_id: appointment.clinic_id,
            service_ids: appointment.service_ids,
          })
        : Promise.resolve([]),
    ]);

    const email: string | undefined =
      user?.email?.email_address ?? user?.email;
    if (!email) return null;

    const clinic = clinicRes?.data ?? clinicRes ?? {};
    const address = clinic.address ?? {};
    const clinicAddress: ClinicMailAddress = {
      description: address.detail ?? address.description ?? '',
      ward: address.ward ?? '',
      district: address.district ?? '',
      city: address.city ?? '',
    };

    return {
      email,
      userName: user?.fullname || user?.username || 'Quý khách',
      appointmentDate: new Date(appointment.date).toLocaleDateString('vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
      appointmentTime:
        APPOINTMENT_SHIFT_LABELS[appointment.shift] ?? appointment.shift,
      clinicName: clinic.clinic_name || clinic.name || '',
      clinicAddress,
      services: (Array.isArray(services) ? services : []).map(
        (s: { name?: string; service_name?: string }) =>
          s.name || s.service_name || '',
      ),
      appointmentId: appointment.id,
      status: appointment.status,
    };
  }

  private request(
    client: ClientProxy,
    cmd: string,
    payload: Record<string, unknown>,
  ): Promise<any> {
    return lastValueFrom(
      client.send({ cmd }, payload).pipe(timeout(APPOINTMENT_RPC_TIMEOUT_MS)),
    ).catch(() => null);
  }
}
