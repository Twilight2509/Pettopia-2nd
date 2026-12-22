export interface MailClinicAddress {
  description: string;
  ward: string;
  district: string;
  city: string;
}

export type AppointmentReminderType = 'appointment' | 'follow_up';

export interface AppointmentReminderDetails {
  reminderType: AppointmentReminderType;
  userName: string;
  appointmentDate: string;
  appointmentTime: string;
  clinicName: string;
  clinicAddress: MailClinicAddress;
  services: string[];
  appointmentId: string;
  note?: string;
}
