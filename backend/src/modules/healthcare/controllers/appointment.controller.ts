import { Controller, Get, UsePipes, ValidationPipe } from '@nestjs/common';
import { AppointmentService } from '../services/appointment.service';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { createRpcError, handleRpcError } from 'src/modules/healthcare/common/error.detail';
import {
  CreateAppointmentDto,
  UpdateAppointmentStatusDto,
  CancelAppointmentDto,
  RescheduleAppointmentDto,
  CreateAppointmentForCustomerDto,
} from 'src/modules/healthcare/dto/appointment.dto';
import { HttpStatus } from '@nestjs/common/enums';

@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
@Controller()
export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) { }

  // Helper function để kiểm tra role (hỗ trợ cả string và array)
  private hasRole(userRole: string | string[], targetRole: string): boolean {
    if (Array.isArray(userRole)) {
      return userRole.some((r) => r === targetRole);
    }
    return userRole === targetRole;
  }

  @MessagePattern({ cmd: 'createAppointment' })
  async createAppointment(
    @Payload() payload: { data: CreateAppointmentDto; user_id: string },
  ) {
    try {
      const result = await this.appointmentService.createAppointment(
        payload.data,
        payload.user_id,
      );

      return {
        status: 'success',
        message: 'Tạo lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }
      console.error('Error in createAppointment:', error);
      throw createRpcError(HttpStatus.INTERNAL_SERVER_ERROR, 'Đã xảy ra lỗi khi tạo lịch hẹn', 'Internal Server Error');
    }
  }

  @MessagePattern({ cmd: 'getAppointments' })
  async getAppointments(
    @Payload()
    payload: {
      role: string | string[];
      userId?: string;
      clinicId?: string;
      page?: number;
      limit?: number;
    },
  ) {
    try {
      const { role, userId, clinicId, page = 1, limit = 10 } = payload;

      const result = await this.appointmentService.getAppointments(
        role,
        userId,
        clinicId,
        page,
        limit,
      );

      return {
        status: 'success',
        message: 'Lấy danh sách lịch hẹn thành công',
        data: result.data,
        pagination: result.pagination,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.getAppointments', error);
    }
  }

  @MessagePattern({ cmd: 'updateAppointmentStatus' })
  async updateAppointmentStatus(
    @Payload()
    payload: {
      appointmentId: string;
      updateData: UpdateAppointmentStatusDto;
      updatedByUserId?: string;
      role?: string | string[];
      clinicId?: string;
    },
  ) {
    try {
      const { appointmentId, updateData, updatedByUserId, role, clinicId } =
        payload;

      if (!appointmentId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID lịch hẹn', 'Bad Request');
      }

      const result = await this.appointmentService.updateAppointmentStatus(
        appointmentId,
        updateData,
        updatedByUserId,
        role,
        clinicId,
      );

      return {
        status: 'success',
        message: 'Cập nhật trạng thái lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError(
        'AppointmentController.updateAppointmentStatus',
        error,
      );
    }
  }

  @MessagePattern({ cmd: 'rescheduleAppointment' })
  async rescheduleAppointment(
    @Payload()
    payload: {
      appointmentId: string;
      userId: string;
      role: string | string[];
      clinicId?: string;
      data: RescheduleAppointmentDto;
    },
  ) {
    try {
      const { appointmentId, userId, role, clinicId, data } = payload;
      if (!appointmentId || !userId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin lịch hẹn hoặc người dùng', 'Bad Request');
      }
      if (!data?.date || !data?.shift_id) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Vui lòng chọn ngày và ca khám mới', 'Bad Request');
      }

      const result = await this.appointmentService.rescheduleAppointment({
        appointmentId,
        userId,
        role,
        clinicId,
        date: data.date,
        shiftId: data.shift_id,
      });

      return {
        status: 'success',
        message: 'Đổi lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.rescheduleAppointment', error);
    }
  }

  @MessagePattern({ cmd: 'cancelAppointment' })
  async cancelAppointment(
    @Payload()
    payload: {
      appointmentId: string;
      cancelledByUserId: string;
      role: string | string[];
      cancelData: CancelAppointmentDto;
      clinicId?: string;
    },
  ) {
    try {
      const { appointmentId, cancelledByUserId, role, cancelData, clinicId } =
        payload;

      if (!appointmentId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID lịch hẹn', 'Bad Request');
      }

      if (!cancelledByUserId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin người hủy', 'Bad Request');
      }

      // Đảm bảo cancelData luôn là object, ngay cả khi undefined
      const safeCancelData = cancelData || {};

      // Nếu role là Clinic mà không có clinicId, lấy từ appointment
      let resolvedClinicId = clinicId;
      if (!resolvedClinicId && this.hasRole(role, 'Clinic')) {
        try {
          const appointment =
            await this.appointmentService['appointmentRepositories'].findById(
              appointmentId,
            );
          if (appointment?.clinic_id) {
            resolvedClinicId = appointment.clinic_id;
          }
        } catch (error) {
          // Nếu không lấy được, sẽ throw lỗi ở service
        }
      }

      // Log để debug
      console.log('Cancel appointment payload:', {
        appointmentId,
        cancelledByUserId,
        role,
        cancelData: safeCancelData,
        clinicId: resolvedClinicId,
      });

      const result = await this.appointmentService.cancelAppointment(
        appointmentId,
        cancelledByUserId,
        role,
        safeCancelData,
        resolvedClinicId,
      );

      return {
        status: 'success',
        message: 'Hủy lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.cancelAppointment', error);
    }
  }

  @MessagePattern({ cmd: 'getAppointmentById' })
  async getAppointmentById(
    @Payload()
    payload: {
      appointmentId: string;
      role: string | string[];
      userId?: string;
      clinicId?: string;
    },
  ) {
    try {
      const { appointmentId, role, userId, clinicId } = payload;

      if (!appointmentId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID lịch hẹn', 'Bad Request');
      }

      const result = await this.appointmentService.getAppointmentById(
        appointmentId,
        role,
        userId,
        clinicId,
      );

      return {
        status: 'success',
        message: 'Lấy thông tin lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.getAppointmentById', error);
    }
  }

  @MessagePattern({ cmd: 'update_appointment' })
  async update(
    @Payload()
    payload: {
      id: string;
      updateData: any;
      role?: string | string[];
      userId?: string;
      clinicId?: string;
    },
  ) {
    try {
      const { id, updateData, role, userId, clinicId } = payload;
      const result = await this.appointmentService.update(
        id,
        updateData,
        role,
        userId,
        clinicId,
      );
      return {
        status: 'success',
        message: 'Cập nhật lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.update', error);
    }
  }

  @MessagePattern({ cmd: 'delete_appointment' })
  async remove(
    @Payload()
    payload: {
      id: string;
      role?: string | string[];
      userId?: string;
      clinicId?: string;
    },
  ) {
    try {
      const { id, role, userId, clinicId } = payload;
      const result = await this.appointmentService.remove(
        id,
        role,
        userId,
        clinicId,
      );
      return {
        status: 'success',
        message: 'Xóa lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.remove', error);
    }
  }

  @MessagePattern({ cmd: 'getTodayAppointmentsForClinic' })
  async getTodayAppointmentsForClinic(
    @Payload()
    payload: {
      clinicId: string;
      statuses?: string[];
      date?: string | Date;
    },
  ) {
    try {
      const { clinicId, statuses, date } = payload;

      if (!clinicId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin phòng khám', 'Bad Request');
      }

      const parsedDate = date ? new Date(date) : undefined;
      const statusEnums = statuses as any;

      const result = await this.appointmentService.getTodayAppointmentsForClinic(
        clinicId,
        statusEnums,
        parsedDate,
      );

      return {
        status: 'success',
        message: 'Lấy danh sách ca khám hôm nay thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError(
        'AppointmentController.getTodayAppointmentsForClinic',
        error,
      );
    }
  }

  @MessagePattern({ cmd: 'getMyAppointments' })
  async getMyAppointments(
    @Payload()
    payload: {
      vetId: string;
    },
  ) {
    try {
      const { vetId } = payload;

      if (!vetId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin bác sĩ thú y', 'Bad Request');
      }

      const result = await this.appointmentService.getMyAppointments(vetId);

      return {
        status: 'success',
        message: 'Lấy danh sách lịch hẹn của bác sĩ thú y thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.getMyAppointments', error);
    }
  }

  @MessagePattern({ cmd: 'assignPetToAppointment' })
  async assignPetToAppointment(
    @Payload()
    payload: {
      appointmentId: string;
      petId: string;
      clinicId?: string;
    },
  ) {
    try {
      const { appointmentId, petId, clinicId } = payload;

      if (!appointmentId || !petId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin lịch hẹn hoặc pet', 'Bad Request');
      }

      const result = await this.appointmentService.assignPetToAppointment(
        appointmentId,
        petId,
        clinicId,
      );

      return {
        status: 'success',
        message: 'Gán pet vào lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.assignPetToAppointment', error);
    }
  }

  @MessagePattern({ cmd: 'assignVetAndStart' })
  async assignVetAndStart(
    @Payload()
    payload: {
      appointmentId: string;
      vetId: string;
    },
  ) {
    try {
      const { appointmentId, vetId } = payload;

      if (!appointmentId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID lịch hẹn', 'Bad Request');
      }

      if (!vetId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID bác sĩ thú y', 'Bad Request');
      }

      const result = await this.appointmentService.assignVetAndStart(
        appointmentId,
        vetId,
      );

      return {
        status: 'success',
        message: 'Phân công bác sĩ thú y và bắt đầu lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.assignVetAndStart', error);
    }
  }

  @MessagePattern({ cmd: 'confirmAppointment' })
  async confirmAppointment(
    @Payload()
    payload: {
      appointmentId: string;
    },
  ) {
    try {
      const { appointmentId } = payload;

      if (!appointmentId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID lịch hẹn', 'Bad Request');
      }

      const result = await this.appointmentService.confirmAppointment(
        appointmentId,
      );

      return {
        status: 'success',
        message: 'Xác nhận lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.confirmAppointment', error);
    }
  }

  @MessagePattern({ cmd: 'checkInAppointment' })
  async checkInAppointment(
    @Payload()
    payload: {
      appointmentId: string;
    },
  ) {
    try {
      const { appointmentId } = payload;

      if (!appointmentId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID lịch hẹn', 'Bad Request');
      }

      const result = await this.appointmentService.checkInAppointment(
        appointmentId,
      );

      return {
        status: 'success',
        message: 'Check-in lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.checkInAppointment', error);
    }
  }

  @MessagePattern({ cmd: 'createMedicalRecordWithMedications' })
  async createMedicalRecordWithMedications(
    @Payload()
    payload: {
      appointmentId: string;
      medicalRecordData: any;
    },
  ) {
    try {
      const { appointmentId, medicalRecordData } = payload;

      if (!appointmentId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID lịch hẹn', 'Bad Request');
      }

      const result = await this.appointmentService.createMedicalRecordWithMedications(
        appointmentId,
        medicalRecordData,
      );

      return {
        status: 'success',
        message: 'Tạo hồ sơ bệnh án với thuốc thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError(
        'AppointmentController.createMedicalRecordWithMedications',
        error,
      );
    }
  }

  @MessagePattern({ cmd: 'completeAppointment' })
  async completeAppointment(
    @Payload()
    payload: {
      appointmentId: string;
    },
  ) {
    try {
      const { appointmentId } = payload;

      if (!appointmentId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID lịch hẹn', 'Bad Request');
      }

      const result = await this.appointmentService.completeAppointment(
        appointmentId,
      );

      return {
        status: 'success',
        message: 'Hoàn thành lịch hẹn thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.completeAppointment', error);
    }
  }

  @MessagePattern({ cmd: 'createAppointmentForCustomer' })
  async createAppointmentForCustomer(
    @Payload()
    payload: {
      data: CreateAppointmentForCustomerDto;
      partner_id: string;
    },
  ) {
    try {
      console.log('createAppointmentForCustomer payload:', {
        partner_id: payload.partner_id,
        data: payload.data,
      });

      const result = await this.appointmentService.createAppointmentForCustomer(
        payload.data,
        payload.partner_id,
      );

      return {
        status: 'success',
        message: 'Tạo lịch hẹn hộ khách hàng thành công',
        data: result,
      };
    } catch (error) {
      console.error('Error in createAppointmentForCustomer controller:', error);
      console.error('Error details:', {
        message: error.message,
        status: error.status,
        code: error.code,
        response: error.response,
      });
      return handleRpcError(
        'AppointmentController.createAppointmentForCustomer',
        error,
      );
    }
  }

  @MessagePattern({ cmd: 'getMedicalRecordsByPet' })
  async getMedicalRecordsByPet(
    @Payload()
    payload: {
      petId: string;
      role?: string | string[];
      clinicId?: string;
      vetId?: string;
    },
  ) {
    try {
      const { petId, role, clinicId, vetId } = payload;

      if (!petId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin petId', 'Bad Request');
      }

      const data = await this.appointmentService.getMedicalRecordsByPet(
        petId,
        role,
        clinicId,
        vetId,
        false, // Explicitly false for external calls
      );

      return {
        status: 'success',
        message: 'Lấy hồ sơ bệnh án theo pet thành công',
        data,
      };
    } catch (error) {
      return handleRpcError(
        'AppointmentController.getMedicalRecordsByPet',
        error,
      );
    }
  }

  @MessagePattern({ cmd: 'getMedicalRecordsByPetInternal' })
  async getMedicalRecordsByPetInternal(
    @Payload()
    payload: {
      petId: string;
      role?: string | string[];
    },
  ) {
    try {
      const { petId, role } = payload;
      // Internal call -> isInternal = true
      // This bypasses strict role checks (like Vet active appointment) and returns unmasked data
      const data = await this.appointmentService.getMedicalRecordsByPet(
        petId,
        role,
        undefined,
        undefined,
        true,
      );

      return {
        status: 'success',
        message: 'Lấy hồ sơ bệnh án (Internal) thành công',
        data,
      };
    } catch (error) {
      return handleRpcError(
        'AppointmentController.getMedicalRecordsByPetInternal',
        error,
      );
    }
  }

  @MessagePattern({ cmd: 'getMedicalRecordByAppointment' })
  async getMedicalRecordByAppointment(
    @Payload()
    payload: {
      appointmentId: string;
      userId: string;
      role: string | string[];
    },
  ) {
    try {
      const { appointmentId, userId, role } = payload;

      if (!appointmentId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID lịch hẹn', 'Bad Request');
      }

      const result = await this.appointmentService.getMedicalRecordByAppointment(
        appointmentId,
        userId,
        role,
      );

      return {
        status: 'success',
        message: 'Lấy hồ sơ bệnh án thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError(
        'AppointmentController.getMedicalRecordByAppointment',
        error,
      );
    }
  }

  @MessagePattern({ cmd: 'updateMedicalRecord' })
  async updateMedicalRecord(
    @Payload()
    payload: {
      appointmentId: string;
      userId: string;
      role: string | string[];
      updateData: any;
    },
  ) {
    try {
      const { appointmentId, userId, role, updateData } = payload;

      if (!appointmentId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID lịch hẹn', 'Bad Request');
      }

      const result = await this.appointmentService.updateMedicalRecord(
        appointmentId,
        userId,
        role,
        updateData,
      );

      return {
        status: 'success',
        message: 'Cập nhật hồ sơ bệnh án thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.updateMedicalRecord', error);
    }
  }

  @MessagePattern({ cmd: 'getAssignedAppointments' })
  async getAssignedAppointments(
    @Payload()
    payload: {
      vetId: string;
      status?: string;
    },
  ) {
    try {
      const { vetId, status } = payload;

      if (!vetId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin ID bác sĩ thú y', 'Bad Request');
      }

      const result = await this.appointmentService.getAssignedAppointments(
        vetId,
        status,
      );

      return {
        status: 'success',
        message: 'Lấy danh sách lịch hẹn được phân công thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError('AppointmentController.getAssignedAppointments', error);
    }
  }

  @MessagePattern({ cmd: 'createAppointmentRating' })
  async createAppointmentRating(
    @Payload()
    payload: {
      appointmentId: string;
      userId: string;
      ratingData: any;
    },
  ) {
    try {
      const { appointmentId, userId, ratingData } = payload;

      if (!appointmentId || !userId) {
        throw createRpcError(HttpStatus.BAD_REQUEST, 'Thiếu thông tin lịch hẹn hoặc người dùng', 'Bad Request');
      }

      const result = await this.appointmentService.createAppointmentRating(
        appointmentId,
        userId,
        ratingData,
      );

      return {
        status: 'success',
        message: 'Tạo đánh giá phòng khám thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError(
        'AppointmentController.createAppointmentRating',
        error,
      );
    }
  }

  @MessagePattern({ cmd: 'getClinicRatingSummary' })
  async getClinicRatingSummary(
    @Payload()
    payload: {
      clinicId: string;
    },
  ) {
    try {
      const { clinicId } = payload;
      const result = await this.appointmentService.getClinicRatingSummary(
        clinicId,
      );

      return {
        status: 'success',
        message: 'Lấy thống kê đánh giá phòng khám thành công',
        data: result,
      };
    } catch (error) {
      return handleRpcError(
        'AppointmentController.getClinicRatingSummary',
        error,
      );
    }
  }
}
