import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTIONS } from 'src/common/database/database.constants';
import { mongoConnection } from 'src/common/database/database.utils';
import { AppController } from './controllers/app.controller';
import { AppService } from './services/app.service';
import { VipExpirationSchedulerService } from './services/vip-expiration-scheduler.service';
import { UsersRepository } from './repositories/user.repositories';
import { User, UserSchema } from './schemas/user.schema';

@Module({
  imports: [
    mongoConnection(DB_CONNECTIONS.customer, 'CUSTOMER_DB_URI'),
    MongooseModule.forFeature(
      [{ name: User.name, schema: UserSchema }],
      DB_CONNECTIONS.customer,
    ),
  ],
  controllers: [AppController],
  providers: [AppService, UsersRepository, VipExpirationSchedulerService],
})
export class CustomerModule {}
