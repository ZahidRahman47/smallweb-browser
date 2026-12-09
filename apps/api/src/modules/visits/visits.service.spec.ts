import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Person, SiteView } from '@smallweb/shared';
import { Types } from 'mongoose';
import type { PeopleService } from '../people/people.service.js';
import type { SitesService } from '../sites/sites.service.js';
import type { RecordVisitDto } from './dto/record-visit.dto.js';
import { encodeCursor } from './history-cursor.js';
import type { VisitRecord } from './schemas/visit.schema.js';
import type { NewVisit, VisitsRepository } from './visits.repository.js';
import { VisitsService } from './visits.service.js';

const ada: Person = { id: new Types.ObjectId().toHexString(), handle: 'ada', name: 'Ada' };

const site = (revisionId: string, title = 'Tide pools'): SiteView => ({
  address: 'tidepool.zz',
  title,
  html: '<p>x</p>',
  author: ada,
  revisionId,
  revisionNumber: 1,
  publishedAt: '2026-12-01T09:00:00.000Z',
});

function setup() {
  const repo = {
    insert: jest.fn<VisitsRepository['insert']>(async (visit: NewVisit) => ({
      ...visit,
      _id: new Types.ObjectId(),
    })),
    hasVisitedBefore: jest.fn<VisitsRepository['hasVisitedBefore']>(async () => false),
    findPage: jest.fn<VisitsRepository['findPage']>(),
  };
  const people = {
    findById: jest.fn<PeopleService['findById']>(async (id) =>
      String(id) === ada.id ? ada : null,
    ),
  };
  const sites = {
    findCurrent: jest.fn<SitesService['findCurrent']>(async () => null),
    findRevision: jest.fn<SitesService['findRevision']>(async () => null),
  };
  const service = new VisitsService(
    repo as unknown as VisitsRepository,
    people as unknown as PeopleService,
    sites as unknown as SitesService,
  );
  return { service, repo, sites };
}

const dto = (overrides: Partial<RecordVisitDto> = {}): RecordVisitDto => ({
  personId: ada.id,
  address: 'tidepool.zz',
  transition: 'link',
  ...overrides,
});

describe('VisitsService', () => {
  describe('record', () => {
    it('records the exact revision that was shown, with its title', async () => {
      const { service, repo, sites } = setup();
      const revisionId = new Types.ObjectId().toHexString();
      sites.findRevision.mockResolvedValue(site(revisionId, 'Old title'));

      const { visit } = await service.record(dto({ revisionId }));

      expect(visit).toMatchObject({ found: true, revisionId, title: 'Old title' });
      expect(repo.insert.mock.calls[0]![0].transition).toBe('link');
    });

    it('decides "found" itself rather than trusting the client', async () => {
      const { service, sites } = setup();
      const bogus = new Types.ObjectId().toHexString();
      sites.findRevision.mockResolvedValue(null);
      sites.findCurrent.mockResolvedValue(null);

      const { visit } = await service.record(dto({ address: 'kelp.zz', revisionId: bogus }));

      expect(visit).toMatchObject({ address: 'kelp.zz', found: false });
      expect(visit.revisionId).toBeUndefined();
      expect(visit.title).toBeUndefined();
    });

    it('records a link to something that is not an address as a Nowhere visit', async () => {
      const { service, sites } = setup();
      const { visit } = await service.record(dto({ address: 'example.com' }));
      expect(visit).toMatchObject({ address: 'example.com', found: false });
      expect(sites.findCurrent).not.toHaveBeenCalled();
    });

    it('says whether the person has been here before', async () => {
      const { service, repo } = setup();
      repo.hasVisitedBefore.mockResolvedValue(true);
      expect((await service.record(dto())).visitedBefore).toBe(true);
    });

    it('rejects an unknown person', async () => {
      const { service } = setup();
      await expect(
        service.record(dto({ personId: new Types.ObjectId().toHexString() })),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('listForPerson', () => {
    const visit = (minute: number): VisitRecord => ({
      _id: new Types.ObjectId(),
      personId: new Types.ObjectId(ada.id),
      address: 'tidepool.zz',
      found: true,
      transition: 'typed',
      at: new Date(Date.UTC(2026, 11, 1, 9, minute)),
    });

    it('returns a cursor pointing after the last visit when more follow', async () => {
      const { service, repo } = setup();
      const page = [visit(30), visit(20)];
      repo.findPage.mockResolvedValue({ visits: page, hasMore: true });

      const result = await service.listForPerson(ada.id, { limit: 2 });

      expect(result.items.map((v) => v.at)).toEqual([
        '2026-12-01T09:30:00.000Z',
        '2026-12-01T09:20:00.000Z',
      ]);
      expect(result.nextCursor).toBe(encodeCursor({ at: page[1]!.at, id: page[1]!._id }));
    });

    it('has no cursor on the last page', async () => {
      const { service, repo } = setup();
      repo.findPage.mockResolvedValue({ visits: [visit(1)], hasMore: false });
      expect((await service.listForPerson(ada.id, { limit: 30 })).nextCursor).toBeNull();
    });

    it('rejects a cursor it did not produce', async () => {
      const { service } = setup();
      await expect(service.listForPerson(ada.id, { limit: 30, cursor: 'junk' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('is a 404 for an unknown person', async () => {
      const { service } = setup();
      await expect(
        service.listForPerson(new Types.ObjectId().toHexString(), { limit: 30 }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
