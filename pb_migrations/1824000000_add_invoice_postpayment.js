/// <reference path="../pb_data/types.d.ts" />

// Флаг «Постоплата» на счёте: при оплате такого счёта серверный хук не создаёт
// автоматический документ. Поле булево и по умолчанию false, поэтому все
// существующие счета сохраняют прежнее поведение без backfill данных.
// Миграция идемпотентна: повторный запуск на базе с уже существующим полем
// ничего не меняет, а обратная миграция удаляет только это поле.

const FIELD = {
  hidden: false,
  id: 'bool_invoice_postpayment',
  name: 'postpayment',
  presentable: false,
  required: false,
  system: false,
  type: 'bool',
};

migrate(
  (app) => {
    const invoices = app.findCollectionByNameOrId('invoices');

    if (!invoices.fields.getByName(FIELD.name)) {
      invoices.fields.add(new Field(FIELD));
    }

    app.save(invoices);
  },
  (app) => {
    const invoices = app.findCollectionByNameOrId('invoices');
    const field = invoices.fields.getByName(FIELD.name);

    if (field) invoices.fields.removeById(field.id);

    app.save(invoices);
  },
);
