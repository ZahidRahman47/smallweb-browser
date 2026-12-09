import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PeopleModule } from '../people/people.module.js';
import { RevisionEntity, RevisionSchema } from './schemas/revision.schema.js';
import { SiteEntity, SiteSchema } from './schemas/site.schema.js';
import { SitesController } from './sites.controller.js';
import { SitesRepository } from './sites.repository.js';
import { SitesService } from './sites.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SiteEntity.name, schema: SiteSchema },
      { name: RevisionEntity.name, schema: RevisionSchema },
    ]),
    PeopleModule,
  ],
  controllers: [SitesController],
  providers: [SitesRepository, SitesService],
  exports: [SitesService],
})
export class SitesModule {}
