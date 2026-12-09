import { Controller, Get } from '@nestjs/common';
import type { Person } from '@smallweb/shared';
import { PeopleService } from './people.service.js';

@Controller('people')
export class PeopleController {
  constructor(private readonly people: PeopleService) {}

  /** Everyone who can browse or publish, for the person picker. */
  @Get()
  list(): Promise<Person[]> {
    return this.people.list();
  }
}
