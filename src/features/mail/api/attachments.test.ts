import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IMailFile } from '@/shared/types';
import type { UploadProgress } from '@/shared/utils/upload-with-progress';
import { deleteMailFile, getMailFiles, uploadMailFiles } from './attachments';

type UploadCall = {
  collection: string;
  formData: FormData;
  onProgress?: (progress: UploadProgress) => void;
};

const h = vi.hoisted(() => ({
  uploadCalls: [] as UploadCall[],
  uploadResults: [] as IMailFile[],
  getFullListResult: [] as IMailFile[],
  getFullListArgs: [] as unknown[],
  deleteArgs: [] as unknown[],
  authModel: { id: 'user-1', name: 'Иван Петров', login: 'ivan', email: 'ivan@test.ru' },
}));

vi.mock('@/api/client', () => ({
  pb: {
    authStore: {
      get model() {
        return h.authModel;
      },
    },
    collection: (name: string) => ({
      getFullList: (...args: unknown[]) => {
        h.getFullListArgs.push({ name, args });
        return Promise.resolve(h.getFullListResult);
      },
      delete: (...args: unknown[]) => {
        h.deleteArgs.push({ name, args });
        return Promise.resolve(true);
      },
    }),
    files: { getURL: () => '' },
  },
}));

vi.mock('@/shared/utils/upload-with-progress', () => ({
  uploadFormDataWithProgress: vi.fn(
    (collection: string, formData: FormData, onProgress?: (progress: UploadProgress) => void) => {
      h.uploadCalls.push({ collection, formData, onProgress });
      const index = h.uploadCalls.length - 1;
      // Эмулируем промежуточный прогресс загрузки текущего файла.
      onProgress?.({ percent: 50, loaded: 0, total: 0, remainingSeconds: 1 });
      const result = h.uploadResults[index];
      if (!result) {
        throw new Error(`Нет заготовленного результата для загрузки #${index + 1}`);
      }
      return Promise.resolve(result);
    },
  ),
}));

function makeMailFile(overrides: Partial<IMailFile> = {}): IMailFile {
  return {
    id: 'file-1',
    mail_id: 'mail-1',
    mail_type: 'incoming',
    organization_id: 'org-1',
    file: ['doc.pdf'],
    name: 'doc.pdf',
    created_by: 'user-1',
    created_by_name: 'Иван Петров',
    ...overrides,
  };
}

beforeEach(() => {
  h.uploadCalls = [];
  h.uploadResults = [];
  h.getFullListResult = [];
  h.getFullListArgs = [];
  h.deleteArgs = [];
  h.authModel = { id: 'user-1', name: 'Иван Петров', login: 'ivan', email: 'ivan@test.ru' };
});

describe('getMailFiles', () => {
  it('запрашивает вложения письма с ожидаемым фильтром и сортировкой', async () => {
    const expected: IMailFile[] = [makeMailFile({ id: 'f-1' }), makeMailFile({ id: 'f-2' })];
    h.getFullListResult = expected;

    const result = await getMailFiles('mail-42', 'incoming');

    expect(result).toEqual(expected);
    expect(h.getFullListArgs).toEqual([
      {
        name: 'mail_files',
        args: [
          {
            filter: 'mail_id = "mail-42" && mail_type = "incoming"',
            sort: 'created',
          },
        ],
      },
    ]);
  });
});

describe('uploadMailFiles', () => {
  it('создаёт отдельную загрузку на каждый файл с корректными полями FormData и сохраняет порядок', async () => {
    const fileA = new File(['a'.repeat(100)], 'alpha.txt', { type: 'text/plain' });
    const fileB = new File(['b'.repeat(300)], 'beta.txt', { type: 'text/plain' });
    const createdA = makeMailFile({ id: 'created-a', name: 'alpha.txt', file: ['alpha.txt'] });
    const createdB = makeMailFile({ id: 'created-b', name: 'beta.txt', file: ['beta.txt'] });
    h.uploadResults = [createdA, createdB];

    const result = await uploadMailFiles('mail-99', 'outgoing', 'org-7', [fileA, fileB]);

    expect(result).toEqual([createdA, createdB]);
    expect(h.uploadCalls).toHaveLength(2);
    expect(h.uploadCalls[0]?.collection).toBe('mail_files');
    expect(h.uploadCalls[1]?.collection).toBe('mail_files');

    const first = h.uploadCalls[0]?.formData;
    const second = h.uploadCalls[1]?.formData;
    expect(first?.get('mail_id')).toBe('mail-99');
    expect(first?.get('mail_type')).toBe('outgoing');
    expect(first?.get('organization_id')).toBe('org-7');
    expect(first?.get('name')).toBe('alpha.txt');
    expect(first?.get('created_by')).toBe('user-1');
    expect(first?.get('created_by_name')).toBe('Иван Петров');
    expect(first?.get('file')).toBe(fileA);

    expect(second?.get('mail_id')).toBe('mail-99');
    expect(second?.get('mail_type')).toBe('outgoing');
    expect(second?.get('organization_id')).toBe('org-7');
    expect(second?.get('name')).toBe('beta.txt');
    expect(second?.get('created_by')).toBe('user-1');
    expect(second?.get('created_by_name')).toBe('Иван Петров');
    expect(second?.get('file')).toBe(fileB);
  });

  it('не вызывает загрузку, когда список вложений пуст', async () => {
    await expect(uploadMailFiles('mail-1', 'incoming', 'org-1', [])).resolves.toEqual([]);

    expect(h.uploadCalls).toEqual([]);
  });

  it('отдаёт накопленный прогресс по байтам для двух файлов разного размера', async () => {
    const fileA = new File(['a'.repeat(100)], 'alpha.txt', { type: 'text/plain' });
    const fileB = new File(['b'.repeat(300)], 'beta.txt', { type: 'text/plain' });
    h.uploadResults = [
      makeMailFile({ id: 'created-a', name: 'alpha.txt' }),
      makeMailFile({ id: 'created-b', name: 'beta.txt' }),
    ];

    const progressEvents: UploadProgress[] = [];
    await uploadMailFiles('mail-1', 'incoming', 'org-1', [fileA, fileB], (progress) => {
      progressEvents.push({ ...progress });
    });

    // Фикстура: fileA=100 байт, fileB=300 байт, total=400.
    // Мок uploadFormDataWithProgress вызывает onProgress один раз с percent=50 для текущего файла.
    // fileA, промежуточный: loaded = 0 + (100*50/100)=50, percent = round(50/400*100)=13
    // fileA, завершение:    loaded = 100, percent = round(100/400*100)=25
    // fileB, промежуточный: loaded = 100 + (300*50/100)=250, percent = round(250/400*100)=63
    // fileB, завершение:    loaded = 400, percent = round(400/400*100)=100
    expect(progressEvents).toEqual([
      { loaded: 50, total: 400, percent: 13, remainingSeconds: 1 },
      { loaded: 100, total: 400, percent: 25 },
      { loaded: 250, total: 400, percent: 63, remainingSeconds: 1 },
      { loaded: 400, total: 400, percent: 100 },
    ]);
  });
});

describe('deleteMailFile', () => {
  it('удаляет запись вложения из коллекции mail_files', async () => {
    await deleteMailFile('file-77');

    expect(h.deleteArgs).toEqual([{ name: 'mail_files', args: ['file-77'] }]);
  });
});
