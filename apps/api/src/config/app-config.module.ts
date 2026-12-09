import { ConfigModule } from '@nestjs/config';
import { envSchema } from './env.validation.js';

/** Loads and validates the environment. Shared by the API and the seed command. */
export const AppConfigModule = ConfigModule.forRoot({
  isGlobal: true,
  validationSchema: envSchema,
});
