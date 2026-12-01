/// <reference path="../pb_data/types.d.ts" />

// Увеличивает лимит размера вложенного файла до 50 МБ (52 428 800 байт)
// для коллекций document_files, invoice_files, mail_files.
//
// maxSize = 0 означает «применить дефолт PocketBase ~5 МБ», отсюда ошибка
// при загрузке файлов больше 5 МБ. Явно проставляем 50 МБ.
migrate(
  (app) => {
    const MAX_SIZE = 50 * 1024 * 1024; // 50 MB in bytes

    for (const name of ['document_files', 'invoice_files', 'mail_files']) {
      const collection = app.findCollectionByNameOrId(name);
      if (!collection) continue;

      const field = collection.fields.getByName('file');
      if (field && field.type === 'file') {
        field.maxSize = MAX_SIZE;
        app.save(collection);
      }
    }
  },
  (app) => {
    // Откат: возвращаем дефолт PocketBase (0 = ~5 МБ)
    for (const name of ['document_files', 'invoice_files', 'mail_files']) {
      const collection = app.findCollectionByNameOrId(name);
      if (!collection) continue;

      const field = collection.fields.getByName('file');
      if (field && field.type === 'file') {
        field.maxSize = 0;
        app.save(collection);
      }
    }
  },
);
