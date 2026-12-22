import { DB_CONNECTIONS } from 'src/common/database/database.constants';
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AppointmentRepository } from '../repositories/appointment.repositories';
import { AppointmentStatus } from '../schemas/appoinment.schema';
import {
  MedicalRecord,
  MedicalRecordDocument,
} from '../schemas/medical_record.schema';
import {
  APPOINTMENT_AUTO_CANCEL_REASON,
  APPOINTMENT_REMINDER_BATCH_LIMIT,
  APPOINTMENT_REMINDER_STATUSES,
  APPOINTMENT_STALE_JOB_INTERVAL_MS,
} from 'src/modules/healthcare/common/appointment.constants';
import { AppointmentNotificationService } from './appointment-notification.service';

/**
 * Job định kỳ cho lịch hẹn:
 * - Confirmed đã qua ngày mà khách không đến -> No_Show
 * - Pending_Confirmation đã qua ngày mà phòng khám chưa xác nhận -> Cancelled
 * - Gửi email nhắc lịch hẹn và lịch tái khám của ngày mai
 */
@Injectable()
export class AppointmentSchedulerService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(AppointmentSchedulerService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly appointmentRepositories: AppointmentRepository,
    private readonly notificationService: AppointmentNotificationService,
    @InjectModel(MedicalRecord.name, DB_CONNECTIONS.healthcare)
    private readonly medicalRecordModel: Model<MedicalRecordDocument>,
  ) {}

  onApplicationBootstrap(): void {
    void this.runJobs();
    this.timer = setInterval(
      () => void this.runJobs(),
      APPOINTMENT_STALE_JOB_INTERVAL_MS,
    );
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async runJobs(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      await this.processStaleAppointments();
      await this.sendAppointmentReminders();
      await this.sendFollowUpReminders();
    } finally {
      this.running = false;
    }
  }

  async processStaleAppointments(): Promise<void> {
    const todayStart = this.startOfDay(0);

    try {
      const noShow = await this.appointmentRepositories.updateStatusForDateBefore(
        todayStart,
        [AppointmentStatus.Confirmed],
        AppointmentStatus.No_Show,
      );
      const autoCancelled =
        await this.appointmentRepositories.updateStatusForDateBefore(
          todayStart,
          [AppointmentStatus.Pending_Confirmation],
          AppointmentStatus.Cancelled,
          APPOINTMENT_AUTO_CANCEL_REASON,
        );

      if (noShow || autoCancelled) {
        this.logger.log(
          `Đã chuyển ${noShow} lịch sang No_Show, tự hủy ${autoCancelled} lịch chưa xác nhận`,
        );
      }
    } catch (error) {
      this.logger.error('Lỗi khi xử lý lịch hẹn quá hạn', error as Error);
    }
  }

  async sendAppointmentReminders(): Promise<void> {
    const from = this.startOfDay(1);
    const to = this.startOfDay(2);
    let sent = 0;

    try {
      while (sent < APPOINTMENT_REMINDER_BATCH_LIMIT) {
        const appointment = await this.appointmentRepositories.claimNextReminder(
          from,
          to,
          APPOINTMENT_REMINDER_STATUSES,
        );
        if (!appointment) break;

        await this.notificationService.notify(
          'sendAppointmentReminder',
          appointment,
          { reminderType: 'appointment' },
        );
        sent++;
      }
      if (sent) this.logger.log(`Đã gửi ${sent} email nhắc lịch hẹn`);
    } catch (error) {
      this.logger.error('Lỗi khi gửi email nhắc lịch hẹn', error as Error);
    }
  }

  async sendFollowUpReminders(): Promise<void> {
    const from = this.startOfDay(1);
    const to = this.startOfDay(2);
    let sent = 0;

    try {
      while (sent < APPOINTMENT_REMINDER_BATCH_LIMIT) {
        const record = await this.medicalRecordModel
          .findOneAndUpdate(
            {
              follow_up_date: { $gte: from, $lt: to },
              follow_up_reminder_sent_at: null,
            },
            { $set: { follow_up_reminder_sent_at: new Date() } },
            { new: true },
          )
          .lean();
        if (!record) break;

        const appointment = await this.appointmentRepositories.findById(
          record.appointment_id,
        );
        if (appointment && record.follow_up_date) {
          await this.notificationService.notify(
            'sendAppointmentReminder',
            appointment,
            {
              reminderType: 'follow_up',
              appointmentDate: new Date(record.follow_up_date).toLocaleDateString(
                'vi-VN',
                { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' },
              ),
              note: record.follow_up_note ?? '',
            },
          );
        }
        sent++;
      }
      if (sent) this.logger.log(`Đã gửi ${sent} email nhắc tái khám`);
    } catch (error) {
      this.logger.error('Lỗi khi gửi email nhắc tái khám', error as Error);
    }
  }

  /** 00:00 của ngày (hôm nay + offsetDays) theo giờ server */
  private startOfDay(offsetDays: number): Date {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + offsetDays);
    return date;
  }
}
