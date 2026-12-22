import { DynamicModule } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

/** Kết nối Mongo có tên, đọc URI từ biến môi trường của module */
export function mongoConnection(
  connectionName: string,
  uriEnvKey: string,
): DynamicModule {
  return MongooseModule.forRootAsync({
    connectionName,
    inject: [ConfigService],
    useFactory: (configService: ConfigService) => ({
      uri: configService.getOrThrow<string>(uriEnvKey),
    }),
  });
}
