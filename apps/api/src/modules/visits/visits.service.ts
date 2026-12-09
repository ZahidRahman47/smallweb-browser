import { Injectable } from '@nestjs/common';
import { type NewVisit, VisitsRepository } from './visits.repository.js';

@Injectable()
export class VisitsService {
  constructor(private readonly visits: VisitsRepository) {}

  /** Records a seeded visit once; running the seed again leaves it untouched. */
  recordSeeded(seedKey: string, visit: NewVisit): Promise<boolean> {
    return this.visits.insertSeeded(seedKey, visit);
  }
}
