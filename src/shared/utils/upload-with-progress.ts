import { pb } from '@/api/client';

export interface UploadProgress {
  loaded: number;
  total: number;
  percent: number;
  /** Оценка оставшегося времени в секундах, если скорость известна. */
  remainingSeconds?: number;
}

/** Загрузка FormData в коллекцию PocketBase с реальным прогрессом отправки. */
export function uploadFormDataWithProgress<T>(
  collection: string,
  formData: FormData,
  onProgress?: (progress: UploadProgress) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const startedAt = Date.now();

    xhr.upload.addEventListener('progress', (event) => {
      if (!event.lengthComputable || !onProgress) return;
      const elapsed = (Date.now() - startedAt) / 1000;
      const speed = elapsed > 0 ? event.loaded / elapsed : 0;
      const remainingSeconds = speed > 0 ? (event.total - event.loaded) / speed : undefined;
      onProgress({
        loaded: event.loaded,
        total: event.total,
        percent: Math.round((event.loaded / event.total) * 100),
        remainingSeconds,
      });
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as T);
        } catch {
          reject(new Error('Некорректный ответ сервера'));
        }
        return;
      }
      try {
        const data = JSON.parse(xhr.responseText) as { message?: string };
        reject(new Error(data.message || `Ошибка загрузки: ${xhr.status}`));
      } catch {
        reject(new Error(`Ошибка загрузки: ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Ошибка сети при загрузке файла')));
    xhr.addEventListener('abort', () => reject(new Error('Загрузка отменена')));

    xhr.open('POST', `${pb.baseURL}/api/collections/${collection}/records`);
    const token = pb.authStore.token;
    if (token) xhr.setRequestHeader('Authorization', token);
    xhr.send(formData);
  });
}
