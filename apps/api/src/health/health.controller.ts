import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
// Mongoose is CommonJS: runtime values come from its default export, types can be named.
import mongoose, { type Connection } from 'mongoose';

/** Liveness check: is the API up, and can it reach the database? */
@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  check(): { status: 'ok'; database: 'up' } {
    if (this.connection.readyState !== mongoose.ConnectionStates.connected) {
      throw new ServiceUnavailableException('Database is not connected.');
    }
    return { status: 'ok', database: 'up' };
  }
}
