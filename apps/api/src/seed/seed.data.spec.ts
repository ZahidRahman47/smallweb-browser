import { readFileSync } from 'node:fs';
import { isAddress } from '@smallweb/shared';
import { planVisits } from './seed-history.js';
import { SEED_HISTORY_START, SEED_PEOPLE, SEED_SITES, SEED_TRAILS } from './seed.data.js';

const html = (file: string) =>
  readFileSync(new URL(`./data/sites/${file}`, import.meta.url), 'utf8');

/** Every href on a page, in order. */
const linksOn = (file: string) => [...html(file).matchAll(/href="([^"]+)"/g)].map((m) => m[1]!);

const siteByAddress = new Map(SEED_SITES.map((s) => [s.address, s]));
const visits = planVisits(SEED_TRAILS, SEED_HISTORY_START);

describe('seed data', () => {
  describe('sites', () => {
    it('has about ten sites at valid, unique addresses', () => {
      expect(SEED_SITES.length).toBeGreaterThanOrEqual(10);
      expect(new Set(SEED_SITES.map((s) => s.address)).size).toBe(SEED_SITES.length);
      for (const site of SEED_SITES) expect(isAddress(site.address)).toBe(true);
    });

    it('is written by known people, with at least two authors owning several sites', () => {
      const handles = new Set(SEED_PEOPLE.map((p) => p.handle));
      const perAuthor = new Map<string, number>();
      for (const site of SEED_SITES) {
        expect(handles.has(site.author)).toBe(true);
        perAuthor.set(site.author, (perAuthor.get(site.author) ?? 0) + 1);
      }
      expect([...perAuthor.values()].filter((n) => n > 1).length).toBeGreaterThanOrEqual(2);
    });

    it('links every page to at least two other real sites', () => {
      for (const site of SEED_SITES) {
        const real = linksOn(site.file).filter((href) => siteByAddress.has(href));
        expect(new Set(real).size).toBeGreaterThanOrEqual(2);
      }
    });

    it('includes links to addresses that never existed', () => {
      const broken = SEED_SITES.flatMap((s) => linksOn(s.file)).filter(
        (href) => !siteByAddress.has(href),
      );
      expect(broken.length).toBeGreaterThanOrEqual(3);
      for (const href of broken) expect(isAddress(href)).toBe(true);
    });
  });

  describe('history', () => {
    it('spans about an hour', () => {
      const first = visits[0]!.at.getTime();
      const last = visits.at(-1)!.at.getTime();
      expect(last - first).toBeGreaterThan(50 * 60_000);
      expect(last - first).toBeLessThanOrEqual(60 * 60_000);
    });

    it('has a unique, stable key for every visit', () => {
      expect(new Set(visits.map((v) => v.seedKey)).size).toBe(visits.length);
      expect(planVisits(SEED_TRAILS, SEED_HISTORY_START)).toEqual(visits);
    });

    it('only follows links that are really on the previous page', () => {
      for (const trail of SEED_TRAILS) {
        trail.steps.forEach(([address, transition], i) => {
          if (transition !== 'link') return;
          const previous = siteByAddress.get(trail.steps[i - 1]![0]);
          expect(previous).toBeDefined();
          expect(linksOn(previous!.file)).toContain(address);
        });
      }
    });

    it('goes back to the page before the previous one', () => {
      for (const trail of SEED_TRAILS) {
        trail.steps.forEach(([address, transition], i) => {
          if (transition === 'back_forward') expect(trail.steps[i - 2]![0]).toBe(address);
        });
      }
    });

    it('has someone who has been nearly everywhere', () => {
      const seenBy = (person: string) =>
        new Set(
          visits
            .filter((v) => v.person === person && siteByAddress.has(v.address))
            .map((v) => v.address),
        );
      const best = Math.max(...SEED_PEOPLE.map((p) => seenBy(p.handle).size));
      expect(best).toBeGreaterThanOrEqual(SEED_SITES.length - 1);
    });

    it('has repeat visits and visits to nowhere', () => {
      const keys = visits.map((v) => `${v.person}|${v.address}`);
      expect(new Set(keys).size).toBeLessThan(keys.length);
      expect(visits.some((v) => !siteByAddress.has(v.address))).toBe(true);
    });
  });
});
