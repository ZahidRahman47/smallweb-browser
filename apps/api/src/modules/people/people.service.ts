import { Injectable } from '@nestjs/common';
import type { Person } from '@smallweb/shared';
import type { Types } from 'mongoose';
import { toPerson } from './people.mapper.js';
import { PeopleRepository } from './people.repository.js';

@Injectable()
export class PeopleService {
  constructor(private readonly people: PeopleRepository) {}

  async list(): Promise<Person[]> {
    const records = await this.people.findAll();
    return records.map(toPerson);
  }

  /** The person, or null when the id is malformed or unknown. */
  async findById(id: string | Types.ObjectId): Promise<Person | null> {
    const record = await this.people.findById(id);
    return record ? toPerson(record) : null;
  }

  async upsert(handle: string, name: string): Promise<Person> {
    return toPerson(await this.people.upsertByHandle(handle, name));
  }
}
