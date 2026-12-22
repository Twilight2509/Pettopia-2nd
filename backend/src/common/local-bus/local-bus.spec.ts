import { Controller, INestApplication, Inject, Module } from '@nestjs/common';
import {
  ClientProxy,
  CustomStrategy,
  MessagePattern,
  Payload,
  RpcException,
} from '@nestjs/microservices';
import { Test } from '@nestjs/testing';
import { lastValueFrom } from 'rxjs';
import { LocalBusModule } from './local-bus.module';
import { LocalBusServer } from './local-bus.server';

class EchoDto {
  text: string;
}

const events: string[] = [];

@Controller()
class EchoController {
  @MessagePattern({ cmd: 'echo' })
  echo(@Payload() data: EchoDto) {
    return { text: data.text, at: new Date('2026-01-01T00:00:00Z') };
  }

  @MessagePattern({ cmd: 'fail' })
  fail() {
    throw new RpcException({ status: 404, message: 'Không tìm thấy' });
  }

  @MessagePattern({ cmd: 'track' })
  track(@Payload() data: { name: string }) {
    events.push(data.name);
  }
}

@Module({ controllers: [EchoController] })
class EchoModule {}

describe('LocalBus', () => {
  let app: INestApplication;
  let client: ClientProxy;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [LocalBusModule, EchoModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.connectMicroservice<CustomStrategy>({ strategy: app.get(LocalBusServer) });
    await app.startAllMicroservices();
    await app.init();
    client = app.get('HEALTHCARE_SERVICE');
  });

  afterAll(() => app.close());

  it('trả về dữ liệu đã qua JSON như khi gửi qua mạng', async () => {
    const res = await lastValueFrom(client.send({ cmd: 'echo' }, { text: 'hi' }));
    expect(res).toEqual({ text: 'hi', at: '2026-01-01T00:00:00.000Z' });
  });

  it('trả lỗi RpcException dạng object thuần', async () => {
    await expect(lastValueFrom(client.send({ cmd: 'fail' }, {}))).rejects.toEqual({
      status: 404,
      message: 'Không tìm thấy',
    });
  });

  it('báo lỗi khi không có handler', async () => {
    await expect(lastValueFrom(client.send({ cmd: 'missing' }, {}))).rejects.toMatch(
      /no matching message handler/,
    );
  });

  it('emit chạy bất đồng bộ, không chặn người gọi', async () => {
    await lastValueFrom(client.emit({ cmd: 'track' }, { name: 'a' }), {
      defaultValue: undefined,
    });
    expect(events).toEqual([]);
    await new Promise((resolve) => setImmediate(resolve));
    await new Promise((resolve) => setImmediate(resolve));
    expect(events).toEqual(['a']);
  });
});
