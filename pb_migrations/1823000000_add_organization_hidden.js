/// <reference path="../pb_data/types.d.ts" />

// Organization visibility flag (`organizations.hidden`).
//
// A hidden organization is removed from every organization list in the UI.
// Admins can still see it, marked as hidden, for 30 seconds after entering the
// secret key combination — that is the only window in which it can be unhidden.
// This is a client-side visibility flag only: it does not change PocketBase
// access rules, so invoices, mails and documents stay reachable by their ids.
//
// PocketBase bools default to `false`, so existing organizations stay visible
// without a backfill.

const FIELD = {
  hidden: false,
  id: 'bool_org_hidden',
  name: 'hidden',
  presentable: false,
  required: false,
  system: false,
  type: 'bool',
};

migrate(
  (app) => {
    const organizations = app.findCollectionByNameOrId('organizations');

    if (!organizations.fields.getByName(FIELD.name)) {
      organizations.fields.add(new Field(FIELD));
    }

    app.save(organizations);
  },
  (app) => {
    const organizations = app.findCollectionByNameOrId('organizations');
    const field = organizations.fields.getByName(FIELD.name);

    if (field) organizations.fields.removeById(field.id);

    app.save(organizations);
  },
);
