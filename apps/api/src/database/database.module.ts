import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import type { Env } from '../config/env.validation.js';

/** One MongoDB connection for the whole app, configured from the environment. */
@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        uri: config.get('MONGODB_URI', { infer: true }),
        // Fail fast with a clear error instead of hanging when the database is unreachable.
        serverSelectionTimeoutMS: 10_000,
        // Indexes are declared on the schemas; build them on startup.
        autoIndex: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
