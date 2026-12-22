import { Logger } from '@nestjs/common';
import {
  BaseRpcContext,
  ClientProxy,
  ReadPacket,
  WritePacket,
} from '@nestjs/microservices';
import { Subscription } from 'rxjs';
import { LocalBusServer } from './local-bus.server';
import { cloneAsWire } from './local-bus.utils';

/**
 * Thay cho ClientProxy TCP: gọi thẳng handler đã đăng ký trong LocalBusServer.
 * Dữ liệu đi/về được clone qua JSON để giữ đúng hành vi như khi gửi qua mạng
 * (Date -> string, document Mongoose -> object thuần, lỗi -> object thuần).
 */
export class LocalBusClient extends ClientProxy {
  private readonly logger = new Logger(LocalBusClient.name);

  constructor(private readonly server: LocalBusServer) {
    super();
  }

  async connect(): Promise<void> {}

  close(): void {}

  unwrap<T>(): T {
    throw new Error('LocalBusClient không có client gốc để unwrap');
  }

  protected publish(
    packet: ReadPacket,
    callback: (packet: WritePacket) => void,
  ): () => void {
    let subscription: Subscription | undefined;
    const handler = this.server.getHandlerByPattern(
      this.normalizePattern(packet.pattern),
    );

    if (!handler) {
      callback({
        err: `There is no matching message handler defined for pattern ${this.normalizePattern(packet.pattern)}`,
        isDisposed: true,
      });
      return () => undefined;
    }

    Promise.resolve(handler(cloneAsWire(packet.data), new BaseRpcContext([])))
      .then((result) => {
        subscription = this.server.transformToObservable(result).subscribe({
          next: (response) => callback({ response: cloneAsWire(response) }),
          error: (err) => callback({ err: cloneAsWire(err), isDisposed: true }),
          complete: () => callback({ isDisposed: true }),
        });
      })
      .catch((err) => callback({ err: cloneAsWire(err), isDisposed: true }));

    return () => subscription?.unsubscribe();
  }

  protected async dispatchEvent<T = undefined>(packet: ReadPacket): Promise<T> {
    const pattern = this.normalizePattern(packet.pattern);
    const handler = this.server.getHandlerByPattern(pattern);
    if (!handler) {
      this.logger.warn(`Không có handler cho sự kiện ${pattern}`);
      return undefined as T;
    }

    // Fire-and-forget như emit() qua mạng: không chặn người gọi, chỉ log lỗi
    setImmediate(() => {
      Promise.resolve(handler(cloneAsWire(packet.data), new BaseRpcContext([])))
        .then((result) =>
          this.server.transformToObservable(result).subscribe({
            error: (err) =>
              this.logger.warn(`Sự kiện ${pattern} lỗi: ${JSON.stringify(cloneAsWire(err))}`),
          }),
        )
        .catch((err) =>
          this.logger.warn(`Sự kiện ${pattern} lỗi: ${(err as Error)?.message}`),
        );
    });
    return undefined as T;
  }
}
