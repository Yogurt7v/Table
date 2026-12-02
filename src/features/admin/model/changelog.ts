/** Одно изменение в версии: описание для пользователя и роли, которых оно касается. */
export interface ChangelogChange {
  description: string;
  roles: string[];
}

/** Версия программы: дата сборки и список изменений. */
export interface ChangelogRelease {
  date: string;
  changes: ChangelogChange[];
}

function isRelease(value: unknown): value is ChangelogRelease {
  if (!value || typeof value !== 'object') return false;
  const release = value as Record<string, unknown>;
  if (typeof release.date !== 'string' || !Array.isArray(release.changes)) return false;

  return release.changes.every((change) => {
    if (!change || typeof change !== 'object') return false;
    const item = change as Record<string, unknown>;
    return typeof item.description === 'string' && Array.isArray(item.roles);
  });
}

/** Читает changelog.txt из public; вызывается только при открытии окна «Что нового». */
export async function loadChangelog(): Promise<ChangelogRelease[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}changelog.txt`);
  if (!response.ok) {
    throw new Error('Файл с изменениями недоступен');
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data) || !data.every(isRelease)) {
    throw new Error('Неверный формат файла с изменениями');
  }

  return data;
}
