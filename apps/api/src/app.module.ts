import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { AppConfigModule } from './config/app-config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { PeopleModule } from './modules/people/people.module.js';
import { SearchModule } from './modules/search/search.module.js';
import { SitesModule } from './modules/sites/sites.module.js';
import { VisitsModule } from './modules/visits/visits.module.js';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    HealthModule,
    PeopleModule,
    SitesModule,
    VisitsModule,
    SearchModule,
  ],
  providers: [
    // Registered here rather than in main.ts so tests that build the app get them too.
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true, // strip properties not declared on the DTO
        forbidNonWhitelisted: true, // ...and reject the request if any were sent
        transform: true, // give handlers real DTO instances with converted types
      }),
    },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
