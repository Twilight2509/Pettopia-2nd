import { Injectable } from '@nestjs/common';
import { CustomTransportStrategy, Server } from '@nestjs/microservices';

/**
 * Transport "trong tiến trình": giữ bảng handler của các @MessagePattern.
 * Nest tự đăng ký handler (kèm pipe/guard/filter) khi gọi startAllMicroservices().
 */
@Injectable()
export class LocalBusServer extends Server implements CustomTransportStrategy {
  listen(callback: () => void): void {
    callback();
  }

  close(): void {}

  on(): void {
    throw new Error('LocalBusServer không hỗ trợ lắng nghe sự kiện transport');
  }

  unwrap<T>(): T {
    throw new Error('LocalBusServer không có server gốc để unwrap');
  }
}
