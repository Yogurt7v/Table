import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadChangelog } from './changelog';

function stubFetch(data: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => data });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('loadChangelog', () => {
  it('отдаёт все релизы из поставляемого файла public/changelog.txt', async () => {
    const raw = readFileSync(resolve(process.cwd(), 'public/changelog.txt'), 'utf-8');
    const expected: unknown = JSON.parse(raw);
    const fetchMock = stubFetch(expected);

    await expect(loadChangelog()).resolves.toEqual(expected);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('changelog.txt'));
  });

  it.each([
    { name: 'объект вместо массива', data: { date: '16 декабря 2026', changes: [] } },
    { name: 'релиз без даты', data: [{ changes: [] }] },
    { name: 'релиз без массива изменений', data: [{ date: '16 декабря 2026' }] },
    {
      name: 'изменение без описания',
      data: [{ date: '16 декабря 2026', changes: [{ roles: [] }] }],
    },
    {
      name: 'изменение с ролями не массивом',
      data: [{ date: '16 декабря 2026', changes: [{ description: 'text', roles: 'all' }] }],
    },
    { name: 'пустое изменение', data: [{ date: '16 декабря 2026', changes: [null] }] },
  ])('отвергает $name', async ({ data }) => {
    stubFetch(data);

    await expect(loadChangelog()).rejects.toThrow('Неверный формат файла с изменениями');
  });
});
