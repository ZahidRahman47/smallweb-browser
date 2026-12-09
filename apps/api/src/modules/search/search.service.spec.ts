import { jest } from '@jest/globals';
import type { SitesService } from '../sites/sites.service.js';
import { SearchService } from './search.service.js';

function setup() {
  const sites = {
    findByText: jest.fn<SitesService['findByText']>(async () => [
      { address: 'weather.zz', title: 'Weather', text: 'Fog by morning.', score: 1.6666667 },
      { address: 'harbour.zz', title: 'Harbour', text: 'Boats wait out the fog.', score: 0.75 },
    ]),
  };
  const service = new SearchService(sites as unknown as SitesService);
  return { service, sites };
}

describe('SearchService', () => {
  it('passes the query and limit to the sites search', async () => {
    const { service, sites } = setup();
    await service.search('fog', 20);
    expect(sites.findByText).toHaveBeenCalledWith('fog', 20);
  });

  it('keeps the order MongoDB ranked the results in', async () => {
    const { service } = setup();
    const response = await service.search('fog', 20);
    expect(response.query).toBe('fog');
    expect(response.results.map((r) => r.address)).toEqual(['weather.zz', 'harbour.zz']);
  });

  it('gives each result a snippet with the matches marked, and a rounded score', async () => {
    const { service } = setup();
    const [first] = (await service.search('fog', 20)).results;
    expect(first).toEqual({
      address: 'weather.zz',
      title: 'Weather',
      snippet: 'Fog by morning.',
      highlights: [[0, 3]],
      score: 1.667,
    });
  });

  it('returns an empty list when nothing matches', async () => {
    const { service, sites } = setup();
    sites.findByText.mockResolvedValueOnce([]);
    expect(await service.search('zebra', 20)).toEqual({ query: 'zebra', results: [] });
  });
});
