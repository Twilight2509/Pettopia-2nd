import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { lastValueFrom } from 'rxjs';
import { ClientProxy } from '@nestjs/microservices';
import { Role, Roles } from 'src/gateway/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/gateway/guard/jwtAuth.guard';
import { RoleGuard } from 'src/gateway/guard/role.guard';

@Controller('api/v1/billing')
export class BiliingController {
  constructor(
    @Inject('BILLING_SERVICE')
    private readonly billingService: ClientProxy,
  ) {}
}
