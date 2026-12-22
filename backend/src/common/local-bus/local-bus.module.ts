import { Global, Module, Provider } from '@nestjs/common';
import { LocalBusServer } from './local-bus.server';
import { LocalBusClient } from './local-bus.client';
import { LOCAL_BUS_CLIENT_TOKENS } from './local-bus.constants';

const clientProviders: Provider[] = LOCAL_BUS_CLIENT_TOKENS.map((token) => ({
  provide: token,
  useExisting: LocalBusClient,
}));

@Global()
@Module({
  providers: [
    LocalBusServer,
    {
      provide: LocalBusClient,
      useFactory: (server: LocalBusServer) => new LocalBusClient(server),
      inject: [LocalBusServer],
    },
    ...clientProviders,
  ],
  exports: [LocalBusServer, ...LOCAL_BUS_CLIENT_TOKENS],
})
export class LocalBusModule {}
