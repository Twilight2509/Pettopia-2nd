export interface ClinicMailAddress {
  description: string;
  ward: string;
  district: string;
  city: string;
}

export interface AppointmentMailDetails {
  email: string;
  userName: string;
  appointmentDate: string;
  appointmentTime: string;
  clinicName: string;
  clinicAddress: ClinicMailAddress;
  services: string[];
  appointmentId: string;
  status: string;
}

export interface RescheduleAppointmentInput {
  appointmentId: string;
  userId: string;
  role: string | string[];
  clinicId?: string;
  date: string;
  shiftId: string;
}
