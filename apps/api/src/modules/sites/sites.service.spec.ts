import { jest } from '@jest/globals';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { Person } from '@smallweb/shared';
import { Types } from 'mongoose';
import type { PeopleService } from '../people/people.service.js';
import type { PublishSiteDto } from './dto/publish-site.dto.js';
import type { RevisionRecord } from './schemas/revision.schema.js';
import type { SiteRecord } from './schemas/site.schema.js';
import { AddressTakenError, StaleRevisionError } from './sites.errors.js';
import type { SitesRepository } from './sites.repository.js';
import { SitesService } from './sites.service.js';

const ada: Person = { id: new Types.ObjectId().toHexString(), handle: 'ada', name: 'Ada' };
const bo: Person = { id: new Types.ObjectId().toHexString(), handle: 'bo', name: 'Bo' };

function siteBy(author: Person, revisionCount = 1): SiteRecord {
  return {
    _id: new Types.ObjectId(),
    address: 'tidepool.zz',
    authorId: new Types.ObjectId(author.id),
    currentRevisionId: new Types.ObjectId(),
    revisionCount,
    title: 'Tide pools',
    text: 'Tide pools',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function revisionOf(site: SiteRecord, number: number): RevisionRecord {
  return {
    _id: site.currentRevisionId,
    siteId: site._id,
    number,
    authorId: site.authorId,
    title: site.title,
    html: '<p>Tide pools</p>',
    text: site.text,
    createdAt: new Date('2026-12-01T09:00:00Z'),
  };
}

function setup() {
  const repo = {
    findByAddress: jest.fn<SitesRepository['findByAddress']>(),
    findRevision: jest.fn<SitesRepository['findRevision']>(),
    createSite: jest.fn<SitesRepository['createSite']>(),
    addRevision: jest.fn<SitesRepository['addRevision']>(),
  };
  const people = {
    findById: jest.fn<PeopleService['findById']>(async (id) => {
      const key = String(id);
      return [ada, bo].find((p) => p.id === key) ?? null;
    }),
  };
  const service = new SitesService(
    repo as unknown as SitesRepository,
    people as unknown as PeopleService,
  );
  return { service, repo };
}

const dto = (overrides: Partial<PublishSiteDto> = {}): PublishSiteDto => ({
  address: 'tidepool.zz',
  title: 'Tide pools',
  html: '<p>Tide pools</p><script>alert(1)</script>',
  authorId: ada.id,
  ...overrides,
});

describe('SitesService', () => {
  describe('getByAddress', () => {
    it('returns the current revision with its author', async () => {
      const { service, repo } = setup();
      const site = siteBy(ada);
      repo.findByAddress.mockResolvedValue(site);
      repo.findRevision.mockResolvedValue(revisionOf(site, 1));

      const view = await service.getByAddress('tidepool.zz');

      expect(view).toMatchObject({ address: 'tidepool.zz', revisionNumber: 1, author: ada });
      expect(repo.findRevision).toHaveBeenCalledWith(site._id, site.currentRevisionId);
    });

    it('is a 404 (Nowhere) when no site lives at the address', async () => {
      const { service, repo } = setup();
      repo.findByAddress.mockResolvedValue(null);
      await expect(service.getByAddress('nowhere.zz')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getRevision', () => {
    it('is a 404 when the revision does not belong to the site', async () => {
      const { service, repo } = setup();
      repo.findByAddress.mockResolvedValue(siteBy(ada));
      repo.findRevision.mockResolvedValue(null);
      await expect(service.getRevision('tidepool.zz', new Types.ObjectId())).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('publish', () => {
    it('creates a new site, storing sanitised HTML and its plain text', async () => {
      const { service, repo } = setup();
      repo.findByAddress.mockResolvedValue(null);
      repo.createSite.mockImplementation(async (address, content) => {
        const site = { ...siteBy(ada), address };
        return { site, revision: { ...revisionOf(site, 1), html: content.html } };
      });

      const view = await service.publish(dto());

      const [, content] = repo.createSite.mock.calls[0]!;
      expect(content.html).toBe('<p>Tide pools</p>');
      expect(content.text).toBe('Tide pools');
      expect(view.html).not.toContain('script');
      expect(view.author).toEqual(ada);
    });

    it("adds a revision to the author's own site", async () => {
      const { service, repo } = setup();
      const site = siteBy(ada, 2);
      repo.findByAddress.mockResolvedValue(site);
      repo.addRevision.mockResolvedValue({ site, revision: revisionOf(site, 3) });

      const view = await service.publish(dto());

      expect(repo.addRevision).toHaveBeenCalledWith(site, expect.anything());
      expect(repo.createSite).not.toHaveBeenCalled();
      expect(view.revisionNumber).toBe(3);
    });

    it("refuses to publish over someone else's site", async () => {
      const { service, repo } = setup();
      repo.findByAddress.mockResolvedValue(siteBy(bo));

      await expect(service.publish(dto())).rejects.toThrow(ConflictException);
      expect(repo.addRevision).not.toHaveBeenCalled();
    });

    it('rejects an unknown author', async () => {
      const { service } = setup();
      await expect(
        service.publish(dto({ authorId: new Types.ObjectId().toHexString() })),
      ).rejects.toThrow(BadRequestException);
    });

    it.each([
      ['two people create the same address at once', new AddressTakenError('tidepool.zz')],
      ['two revisions are published at once', new StaleRevisionError('tidepool.zz')],
    ])('answers 409 when %s', async (_case, error) => {
      const { service, repo } = setup();
      repo.findByAddress.mockResolvedValue(null);
      repo.createSite.mockRejectedValue(error);
      await expect(service.publish(dto())).rejects.toThrow(ConflictException);
    });
  });
});
