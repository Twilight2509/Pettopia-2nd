import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { lastValueFrom } from 'rxjs';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { Role, Roles } from 'src/gateway/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/gateway/guard/jwtAuth.guard';
import { RoleGuard } from 'src/gateway/guard/role.guard';
import { UserToken } from 'src/gateway/decorators/user.decorator';
import { VerifiedGuard } from 'src/gateway/guard/verified.guard';
import { ClinicUpdateGuard } from 'src/gateway/guard/clinic-update.guard';

@Controller('api/v1/partner')
export class PartnerController {
  constructor(
    @Inject('PARTNER_SERVICE') private readonly partnerService: ClientProxy,
  ) { }

  // @UseGuards(JwtAuthGuard)
  @Post('/clinic/register')
  @HttpCode(HttpStatus.CREATED)
  async clinicRegister(@Body() data: any, @UserToken('id') user_id: string) {
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'registerClinic' }, { ...data, user_id: user_id || data.user_id }),
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('/clinic/form') // Cụ thể: lấy danh sách form
  @HttpCode(HttpStatus.OK)
  async getAllClinicForm(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('status') status?: string,
  ): Promise<any> {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'getAllClinicForm' },
        { page, limit, status },
      ),
    );
  }

  @Get('/clinic/form/:id') // Cụ thể: lấy chi tiết form
  @HttpCode(HttpStatus.OK)
  async getClinicFormById(@Param('id') idForm: string) {
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'getClinicFormById' }, { id: idForm }),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Post('/clinic/status/:id')
  @HttpCode(HttpStatus.OK)
  async updateStatusClinicForm(
    @Param('id') idForm: string,
    @Body() body: any,
    @UserToken('id') review_by: string,
  ) {
    const payload = { id: idForm, ...body, review_by };
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'updateStatusClinicForm' }, payload),
    );
  }

  @UseGuards(ClinicUpdateGuard)
  @Put('/verify-clinic/update-form/:id')
  @HttpCode(HttpStatus.OK)
  async updateClinicForm(@Param('id') id: string, @Body() dto: any) {
    if (!id) {
      throw new RpcException('Thiếu ID phòng khám trong URL');
    }
    const payload = { id, dto };
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'updateClinicForm' }, payload),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Get('/clinic/shift')
  @HttpCode(HttpStatus.OK)
  async getClinicShifts(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 10,
    @UserToken('id') clinic_id: any,
  ) {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'getClinicShifts' },
        { clinic_id, page, limit },
      ),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Post('/clinic/shift')
  @HttpCode(HttpStatus.CREATED)
  async createClinicShift(@Body() data: any, @UserToken('id') clinic_id: any) {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'createClinicShift' },
        { ...data, clinic_id },
      ),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Put('/clinic/shift/:id')
  @HttpCode(HttpStatus.OK)
  async updateClinicShift(
    @Param('id') idShift: string,
    @Body() updateData: any,
  ) {
    const payload = { id: idShift, ...updateData };
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'updateClinicShift' }, payload),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Delete('/clinic/shift/:id')
  @HttpCode(HttpStatus.OK)
  async deleteClinicShift(
    @Param('id') idShift: string,
    @UserToken('clinic_id') clinic_id: string,
  ) {
    if (!idShift || !clinic_id) {
      throw new BadRequestException('Thiếu thông tin bắt buộc');
    }
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'deleteClinicShift' },
        { id: idShift, clinic_id },
      ),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Patch('/clinic/shift/:id/status')
  @HttpCode(HttpStatus.OK)
  async updateClinicShiftStatus(
    @Param('id') idShift: string,
    @Body('is_active') is_active: boolean,
  ) {
    const payload = { id: idShift, is_active };
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'updateClinicShiftStatus' }, payload),
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('/clinic/shift/:clinic_id')
  @HttpCode(HttpStatus.OK)
  async getShiftsByClinicId(@Param('clinic_id') clinic_id: string) {
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'getShiftsByClinicId' }, { clinic_id }),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Post('/clinic/invitations')
  @HttpCode(HttpStatus.CREATED)
  async inviteClinicMember(
    @Body('email') invited_email: string,
    @Body('role') role: string,
    @UserToken('clinic_id') clinic_id: string,
    @UserToken('id') invited_by: string,
  ) {
    if (!clinic_id)
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: 'Không xác định được phòng khám.',
      });
    if (!invited_email)
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: 'Email lời mời là bắt buộc.',
      });
    if (!role)
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: 'Vai trò lời mời là bắt buộc.',
      });

    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'createClinicMemberInvitation' },
        { clinic_id, invited_email, role, invited_by },
      ),
    );
  }

  @Post('/clinic/invitations/:token/accept')
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.USER, Role.VET)
  @HttpCode(HttpStatus.OK)
  async acceptClinicInvitation(
    @Param('token') token: string,
    @UserToken('id') vet_id: string,
  ) {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'acceptClinicMemberInvitation' },
        { token, vet_id },
      ),
    );
  }

  // Endpoint public để decline từ email link (không cần auth)
  @Post('/clinic/invitations/:token/decline')
  @HttpCode(HttpStatus.OK)
  async declineClinicInvitationPublic(@Param('token') token: string) {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'declineClinicMemberInvitation' },
        { token },
      ),
    );
  }

  // Endpoint với auth cho decline từ ứng dụng
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.VET)
  @Post('/clinic/invitations/:token/decline-auth')
  @HttpCode(HttpStatus.OK)
  async declineClinicInvitation(@Param('token') token: string) {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'declineClinicMemberInvitation' },
        { token },
      ),
    );
  }

  // Endpoint cho Clinic xem members của chính mình
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Get('/clinic/members/vets')
  @HttpCode(HttpStatus.OK)
  async getClinicMembers(
    @UserToken() user: any,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 10,
  ) {
    console.log('DEBUG_V2_PARTNER_CONTROLLER Decoded User:', JSON.stringify(user, null, 2));
    console.log('DEBUG_V2_PARTNER_CONTROLLER typeof user:', typeof user);
    if (user) {
      console.log('DEBUG_V2_PARTNER_CONTROLLER user.id:', user.id);
      console.log('DEBUG_V2_PARTNER_CONTROLLER user.clinic_id:', user.clinic_id);
    }
    const clinicId = user?.clinic_id;
    if (!clinicId) throw new BadRequestException('Thiếu thông tin phòng khám trong Token');
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'getClinicMembers' },
        { clinic_id: clinicId, page, limit },
      ),
    );
  }

  // Endpoint cho Admin/Staff xem members của clinic bất kỳ
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Get('/clinic/:clinic_id/members/vets')
  @HttpCode(HttpStatus.OK)
  async getClinicMembersByAdmin(
    @Param('clinic_id') clinicId: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 10,
  ) {
    if (!clinicId) throw new BadRequestException('Thiếu thông tin phòng khám');
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'getClinicMembers' },
        { clinic_id: clinicId, page, limit },
      ),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Delete('/clinic/members/:memberId')
  @HttpCode(HttpStatus.OK)
  async removeClinicMember(
    @Param('memberId') memberId: string,
    @UserToken('clinic_id') clinicId: string,
  ) {
    if (!memberId || !clinicId)
      throw new BadRequestException('Thiếu thông tin bắt buộc');
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'removeMemberFromClinic' },
        { clinicId, memberId },
      ),
    );
  }

  @Patch('/clinic/me')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  async updateMyClinicInfo(
    @UserToken('id') clinic_id: string,
    @Body() updateData: any,
  ) {
    const payload = { id: clinic_id, ...updateData };
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'updateClinicInfo' }, payload),
    );
  }

  @Patch('/clinic/active/:id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  async updateClinicActiveStatus(
    @Param('id') idClinic: string,
    @Body('is_active') is_active: boolean,
  ) {
    const payload = { id: idClinic, is_active };
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'updateClinicActiveStatus' }, payload),
    );
  }

  // >>> ĐẶT CÁC ROUTE CLINIC CHỨA :ID XUỐNG DƯỚI CÙNG CỦA NHÓM CLINIC <<<

  @Patch('/clinic/:id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  async updateClinicInfo(
    @Param('id') idClinic: string,
    @Body() updateData: any,
  ) {
    const payload = { id: idClinic, ...updateData };
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'updateClinicInfo' }, payload),
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('/clinic/:id') // Route generic cho Clinic
  @HttpCode(HttpStatus.OK)
  async getClinicById(@Param('id') idClinic: string) {
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'getClinicById' }, { id: idClinic }),
    );
  }

  @Get('/clinic') // Route gốc
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.ADMIN, Role.STAFF, Role.USER)
  @HttpCode(HttpStatus.OK)
  async findAllClinic(
    @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10,
    @UserToken('role') userRole: string | string[],
  ): Promise<any> {
    // Xử lý role có thể là string hoặc array
    const roles = Array.isArray(userRole) ? userRole : [userRole];
    const isAdminOrStaff =
      roles.includes(Role.ADMIN) || roles.includes(Role.STAFF);

    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'findAllClinic' },
        {
          page,
          limit,
          isAdminOrStaff,
        },
      ),
    );
  }

  // ==================================================================
  // KHU VỰC VET (BÁC SĨ THÚ Y) - SỬA LỖI 404 TẠI ĐÂY
  // ==================================================================

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.USER)
  @Post('/vet/register')
  @HttpCode(HttpStatus.OK)
  async vetRegister(@Body() data: any, @UserToken('id') user_id: string) {
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'registerVet' }, { ...data, user_id }),
    );
  }

  // QUAN TRỌNG: Đẩy /vet/form lên TRƯỚC /vet/:id
  @Get('/vet/form')
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.STAFF, Role.ADMIN, Role.CLINIC)
  @HttpCode(HttpStatus.OK)
  async getAllVetForm(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 10,
    @Query('status') status?: string,
  ): Promise<any> {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'getAllVetForm' },
        { page, limit, status },
      ),
    );
  }

  @Get('/vet/form/:id')
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.STAFF, Role.ADMIN, Role.CLINIC)
  @HttpCode(HttpStatus.OK)
  async getVetFormById(@Param('id') id: string): Promise<any> {
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'getVetFormById' }, { id }),
    );
  }

  @Patch('/vet/status/form/:id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  async updateVetFormStatus(
    @Param('id') id: string,
    @Body() data: any,
    @UserToken('id') review_by: string,
  ) {
    const { status, note } = data;
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'updateVetFormStatus' },
        { status, note, review_by, id },
      ),
    );
  }

  // Route chứa :id xuống dưới cùng của nhóm VET
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.STAFF, Role.ADMIN, Role.CLINIC)
  @Get('/vet/:id')
  @HttpCode(HttpStatus.OK)
  async getVetById(
    @Param('id') id: string,
    @UserToken('role') roles: string[],
    @UserToken('clinic_id') clinic_id: string,
  ) {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'getVetById' },
        { roles, clinic_id, vet_id: id },
      ),
    );
  }

  // ==================================================================
  // KHU VỰC SERVICE (DỊCH VỤ)
  // ==================================================================

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Get('/service/all') // Static path
  @HttpCode(HttpStatus.OK)
  async getAllServices(
    @UserToken('clinic_id') clinic_id: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 10,
  ) {
    console.log('ládlakjsd', clinic_id);
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'getAllServicesFollowClinicId' },
        { clinic_id, page, limit },
      ),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Get('/service/all/admin') // Static path
  @HttpCode(HttpStatus.OK)
  async getAllServicesForAdmin(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 10,
  ) {
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'getAllService' }, { page, limit }),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Patch('/service/:id/deactivate') // Cụ thể hơn /service/:id
  @HttpCode(HttpStatus.OK)
  async deactivateService(@Param('id') id: string) {
    if (!id) {
      throw new RpcException({
        status: HttpStatus.BAD_REQUEST,
        message: 'Thiếu mã dịch vụ',
      });
    }

    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'updateServiceStatus' },
        { id, is_active: false },
      ),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Post('/service')
  @HttpCode(HttpStatus.CREATED)
  async createService(@Body() data: any, @UserToken('id') clinic_id: string) {
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'createService' }, { data, clinic_id }),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Get('/service')
  @HttpCode(HttpStatus.OK)
  async getMyServices(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 10,
    @UserToken('id') clinic_id: string,
  ) {
    console.log('DEBUG: getMyServices - clinic_id:', clinic_id);
    if (!clinic_id) {
       console.error('DEBUG: Missing clinic_id in UserToken');
    }
    const result = await lastValueFrom(
      this.partnerService.send(
        { cmd: 'getServicesByClinicId' },
        { clinic_id, page, limit },
      ),
      { defaultValue: null }
    );
    if (!result) {
      console.error('DEBUG: Received empty/null response from partner-service');
      throw new HttpException('Lỗi kết nối đến dịch vụ đối tác (Empty Response)', HttpStatus.INTERNAL_SERVER_ERROR);
    }
    return result;
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Patch('/service/status/:id')
  @HttpCode(HttpStatus.OK)
  async updateServiceStatus(
    @Param('id') idService: string,
    @Body('is_active') is_active: boolean,
  ) {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'updateServiceStatus' },
        { id: idService, is_active },
      ),
    );
  }

  // LƯU Ý: Hai API GET dưới đây có thể gây xung đột nếu không cẩn thận vì chúng cùng cấu trúc /service/:param
  // NestJS sẽ chọn cái đầu tiên khớp.

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.USER)
  @Get('/service/:clinic_id') // Lấy service theo clinic_id (cho User)
  @HttpCode(HttpStatus.OK)
  async getServicesByClinicId(@Param('clinic_id') clinic_id: string) {
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'getServicesByClinicId' }, { clinic_id }),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.ADMIN, Role.STAFF, Role.CLINIC)
  @Get('/service/:id') // Lấy chi tiết service (Cho Admin/Clinic)
  @HttpCode(HttpStatus.OK)
  async getServiceById(@Param('id') id: string) {
    return await lastValueFrom(
      this.partnerService.send({ cmd: 'getServiceById' }, { id }),
    );
  }

  // >>> Các route DELETE/PATCH có :id xuống dưới

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC, Role.ADMIN, Role.STAFF)
  @Patch('/service/:id')
  async update(
    @Param('id') id: string,
    @Body() updateServiceDto: any,
    @UserToken('clinic_id') clinic_id: string,
    @UserToken('role') role: string | string[],
  ) {
    const roles = Array.isArray(role) ? role : [role];
    const isAdminOrStaff = roles.includes(Role.ADMIN) || roles.includes(Role.STAFF);

    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'update_service' },
        { serviceId: id, updateServiceDto, clinic_id, isAdminOrStaff },
      ),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Delete(':id') // Tương tự patch trên
  async remove(@Param('id') id: string, @UserToken('clinic_id') clinic_id: any) {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'remove_service' },
        { serviceId: id, clinic_id },
      ),
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @Roles(Role.CLINIC)
  @Delete('/service/:id')
  @HttpCode(HttpStatus.OK)
  async deleteService(
    @Param('id') serviceId: string,
    @UserToken('clinic_id') clinic_id: string,
  ) {
    return await lastValueFrom(
      this.partnerService.send(
        { cmd: 'remove_service' },
        { serviceId, clinic_id },
      ),
    );
  }
}
