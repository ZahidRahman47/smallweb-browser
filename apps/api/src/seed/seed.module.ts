import { Module } from '@nestjs/common';
import { AppConfigModule } from '../config/app-config.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { PeopleModule } from '../modules/people/people.module.js';
import { SitesModule } from '../modules/sites/sites.module.js';
import { VisitsModule } from '../modules/visits/visits.module.js';
import { SeedService } from './seed.service.js';

/** The API's own modules, without HTTP: the seed uses exactly the same rules. */
@Module({
  imports: [AppConfigModule, DatabaseModule, PeopleModule, SitesModule, VisitsModule],
  providers: [SeedService],
})
export class SeedModule {}
