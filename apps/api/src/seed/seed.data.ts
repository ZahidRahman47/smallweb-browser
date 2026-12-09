import type { Transition } from '@smallweb/shared';

/**
 * Everything the seed puts in the database. Fixed data only: no randomness and
 * no "now", so the same command always produces the same web (FR-10.6).
 */

export interface SeedPerson {
  handle: string;
  name: string;
}

export interface SeedSite {
  address: string;
  title: string;
  /** Handle of the author. */
  author: string;
  /** File in ./data/sites holding the page HTML. */
  file: string;
}

/** One step of a trail: go to `address` this way, then stay `dwell` seconds. */
export type SeedStep = [address: string, transition: Transition, dwell?: number];

/** A run of browsing by one person, starting `startMinute` after SEED_HISTORY_START. */
export interface SeedTrail {
  person: string;
  startMinute: number;
  steps: SeedStep[];
}

/** History begins at a fixed moment so seeded visits never change between runs. */
export const SEED_HISTORY_START = new Date('2026-12-01T09:00:00.000Z');

export const SEED_PEOPLE: SeedPerson[] = [
  { handle: 'ada', name: 'Ada Okafor' },
  { handle: 'bram', name: 'Bram Visser' },
  { handle: 'celine', name: 'Céline Moreau' },
  { handle: 'dev', name: 'Dev Raman' },
  { handle: 'eunji', name: 'Eun-ji Park' },
  { handle: 'femi', name: 'Femi Adeyemi' },
  { handle: 'greta', name: 'Greta Lind' },
];

/** Four authors, each with more than one site. Eun-ji, Femi and Greta only read. */
export const SEED_SITES: SeedSite[] = [
  {
    address: 'tidepool.zz',
    title: 'What lives in the tide pools',
    author: 'ada',
    file: 'tidepool.html',
  },
  {
    address: 'lighthouse.zz',
    title: 'The lighthouse on Gull Point',
    author: 'ada',
    file: 'lighthouse.html',
  },
  {
    address: 'field-notes.zz',
    title: 'Field notes: birds of the shore',
    author: 'ada',
    file: 'field-notes.html',
  },
  { address: 'harbour.zz', title: 'Welcome to the harbour', author: 'bram', file: 'harbour.html' },
  {
    address: 'night-market.zz',
    title: 'The Friday night market',
    author: 'bram',
    file: 'night-market.html',
  },
  { address: 'bakery.zz', title: 'The harbour bakery', author: 'bram', file: 'bakery.html' },
  { address: 'ferry.zz', title: 'The island ferry', author: 'celine', file: 'ferry.html' },
  { address: 'radio.zz', title: 'Bay Community Radio', author: 'celine', file: 'radio.html' },
  { address: 'weather.zz', title: 'Reading the sky', author: 'dev', file: 'weather.html' },
  { address: 'stargazing.zz', title: 'Dark sky guide', author: 'dev', file: 'stargazing.html' },
];

/**
 * About an hour of browsing (FR-10.4). Addresses that never existed
 * (kelp.zz, keeper-diary.zz…) are followed like any other link and recorded
 * as Nowhere visits. Every link step follows a link that really is on the
 * previous page.
 */
export const SEED_TRAILS: SeedTrail[] = [
  // Eun-ji: the long wander that reaches every site.
  {
    person: 'eunji',
    startMinute: 0,
    steps: [
      ['harbour.zz', 'typed', 90],
      ['ferry.zz', 'link', 120],
      ['lighthouse.zz', 'link', 150],
      ['tidepool.zz', 'link', 180],
      ['kelp.zz', 'link', 20],
      ['tidepool.zz', 'back_forward', 60],
      ['field-notes.zz', 'link', 140],
      ['weather.zz', 'link', 100],
      ['stargazing.zz', 'link', 160],
      ['radio.zz', 'link', 90],
      ['night-market.zz', 'link', 120],
      ['bakery.zz', 'link', 100],
      ['sourdough-club.zz', 'link', 15],
      ['bakery.zz', 'back_forward', 30],
      ['harbour.zz', 'link'],
    ],
  },
  // Femi: food first.
  {
    person: 'femi',
    startMinute: 5,
    steps: [
      ['night-market.zz', 'typed', 200],
      ['bakery.zz', 'link', 150],
      ['night-market.zz', 'back_forward', 60],
      ['radio.zz', 'link', 120],
      ['harbour.zz', 'typed', 90],
      ['night-market.zz', 'link'],
    ],
  },
  // Greta: arrives from a search for "fog", hits two dead ends.
  {
    person: 'greta',
    startMinute: 12,
    steps: [
      ['lighthouse.zz', 'search', 180],
      ['keeper-diary.zz', 'link', 15],
      ['lighthouse.zz', 'back_forward', 40],
      ['tidepool.zz', 'link', 200],
      ['ferry.zz', 'link', 90],
      ['island.zz', 'link', 10],
      ['ferry.zz', 'back_forward', 45],
      ['weather.zz', 'link'],
    ],
  },
  // Ada checks her own pages.
  {
    person: 'ada',
    startMinute: 20,
    steps: [
      ['tidepool.zz', 'typed', 60],
      ['lighthouse.zz', 'link', 60],
      ['field-notes.zz', 'typed'],
    ],
  },
  // Dev: from the weather to the stars.
  {
    person: 'dev',
    startMinute: 28,
    steps: [
      ['weather.zz', 'typed', 90],
      ['stargazing.zz', 'link', 150],
      ['observatory.zz', 'link', 10],
      ['stargazing.zz', 'back_forward', 40],
      ['lighthouse.zz', 'link'],
    ],
  },
  // Bram: the harbour camera he linked to still doesn't exist.
  {
    person: 'bram',
    startMinute: 33,
    steps: [
      ['harbour.zz', 'typed', 45],
      ['harbour-cam.zz', 'link', 10],
      ['harbour.zz', 'back_forward', 30],
      ['night-market.zz', 'link', 60],
      ['bakery.zz', 'link'],
    ],
  },
  // Céline: ferry, radio, then a search for the night-sky show.
  {
    person: 'celine',
    startMinute: 37,
    steps: [
      ['ferry.zz', 'typed', 60],
      ['radio.zz', 'link', 90],
      ['stargazing.zz', 'search'],
    ],
  },
  // Repeat visits.
  {
    person: 'femi',
    startMinute: 41,
    steps: [
      ['night-market.zz', 'typed', 60],
      ['night-market.zz', 'reload'],
    ],
  },
  { person: 'bram', startMinute: 47, steps: [['night-market.zz', 'typed']] },
  {
    person: 'greta',
    startMinute: 50,
    steps: [
      ['tidepool.zz', 'history', 120],
      ['field-notes.zz', 'link'],
    ],
  },
  {
    person: 'eunji',
    startMinute: 52,
    steps: [
      ['lighthouse.zz', 'history', 90],
      ['harbour.zz', 'link'],
    ],
  },
  { person: 'ada', startMinute: 55, steps: [['tidepool.zz', 'typed']] },
];
