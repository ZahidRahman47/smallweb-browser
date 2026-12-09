import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PeopleController } from './people.controller.js';
import { PeopleRepository } from './people.repository.js';
import { PeopleService } from './people.service.js';
import { PersonEntity, PersonSchema } from './schemas/person.schema.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: PersonEntity.name, schema: PersonSchema }])],
  controllers: [PeopleController],
  providers: [PeopleRepository, PeopleService],
  // Other modules (sites, visits, seed) look people up through the service, never the repository.
  exports: [PeopleService],
})
export class PeopleModule {}
