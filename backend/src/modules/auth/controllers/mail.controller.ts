import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MailTemplateService } from '../services/mail.template.service';
import { AppointmentReminderDetails } from 'src/modules/auth/common/mail.models';

@Controller()
export class MailController {
  constructor(private readonly mailService: MailTemplateService) {}

  @MessagePattern({ cmd: 'invite_vet' })
  async inviteVet(@Payload() data: { email: string; clinic_id: string }) {
    return this.mailService.inviteVet(data.email, data.clinic_id);
  }

  @MessagePattern({ cmd: 'sendClinicMemberInvitation' })
  async sendClinicMemberInvitation(
    @Payload()
    data: {
      email: string;
      clinicName: string;
      role: string;
      inviteLink: string;
      declineLink?: string;
      expiresAt: string;
    },
  ) {
    return this.mailService.sendClinicMemberInvitation(data);
  }
  @MessagePattern({ cmd: 'sendClinicVerificationMail' })
  async sendClinicVerificationMail(@Payload() data: { clinic_id: string }) {
    return this.mailService.sendClinicVerificationMail(data.clinic_id);
  }

  @MessagePattern({ cmd: 'sendClinicWelcomeEmail' })
  async sendClinicWelcomeEmail(
    @Payload()
    data: {
      email: string;
      clinicName: string;
      representativeName: string;
      username: string;
      password: string;
    },
  ) {
    return this.mailService.sendClinicWelcomeEmail(
      data.email,
      data.clinicName,
      data.representativeName,
      data.username,
      data.password,
    );
  }

  @MessagePattern({ cmd: 'sendAppointmentConfirmation' })
  async sendAppointmentConfirmation(
    @Payload()
    data: {
      email: string;
      appointmentDetails: {
        userName: string;
        appointmentDate: string;
        appointmentTime: string;
        clinicName: string;
        clinicAddress:
          | string
          | {
              description: string;
              ward: string;
              district: string;
              city: string;
            };
        services: string[];
        appointmentId: string;
      };
    },
  ) {
    const { appointmentDetails } = data;

    const formattedAppointmentDetails = {
      ...appointmentDetails,
      clinicAddress:
        typeof appointmentDetails.clinicAddress === 'string'
          ? {
              description: appointmentDetails.clinicAddress,
              ward: '',
              district: '',
              city: '',
            }
          : appointmentDetails.clinicAddress,
    };

    return this.mailService.sendAppointmentConfirmation(
      data.email,
      formattedAppointmentDetails,
    );
  }

  @MessagePattern({ cmd: 'sendAppointmentStatusUpdate' })
  async sendAppointmentStatusUpdate(
    @Payload()
    data: {
      email: string;
      appointmentDetails: {
        userName: string;
        appointmentDate: string;
        appointmentTime: string;
        clinicName: string;
        clinicAddress:
          | string
          | {
              description: string;
              ward: string;
              district: string;
              city: string;
            };
        services: string[];
        appointmentId: string;
        status: string;
      };
    },
  ) {
    const { appointmentDetails } = data;

    const formattedAppointmentDetails = {
      ...appointmentDetails,
      clinicAddress:
        typeof appointmentDetails.clinicAddress === 'string'
          ? {
              description: appointmentDetails.clinicAddress,
              ward: '',
              district: '',
              city: '',
            }
          : appointmentDetails.clinicAddress,
    };

    return this.mailService.sendAppointmentStatusUpdate(
      data.email,
      formattedAppointmentDetails,
    );
  }

  @MessagePattern({ cmd: 'sendAppointmentReminder' })
  async sendAppointmentReminder(
    @Payload()
    data: { email: string; appointmentDetails: AppointmentReminderDetails },
  ) {
    return this.mailService.sendAppointmentReminder(
      data.email,
      data.appointmentDetails,
    );
  }

  @MessagePattern({ cmd: 'sendAppointmentCancellation' })
  async sendAppointmentCancellation(
    @Payload()
    data: {
      email: string;
      appointmentDetails: {
        userName: string;
        appointmentDate: string;
        appointmentTime: string;
        clinicName: string;
        clinicAddress:
          | string
          | {
              description: string;
              ward: string;
              district: string;
              city: string;
            };
        services: string[];
        appointmentId: string;
        cancelReason: string;
      };
    },
  ) {
    const { appointmentDetails } = data;

    const formattedAppointmentDetails = {
      ...appointmentDetails,
      clinicAddress:
        typeof appointmentDetails.clinicAddress === 'string'
          ? {
              description: appointmentDetails.clinicAddress,
              ward: '',
              district: '',
              city: '',
            }
          : appointmentDetails.clinicAddress,
    };

    return this.mailService.sendAppointmentCancellation(
      data.email,
      formattedAppointmentDetails,
    );
  }
}
