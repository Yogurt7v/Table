import type { ReactNode } from 'react';
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DatePinnedProvider, useDatePinned } from './DatePinnedContext';
import { InvoiceNavigationProvider, useInvoiceNavigation } from './InvoiceNavigationContext';
import { SearchProvider, useSearch } from './SearchContext';

const values: unknown[] = [];

function capture<T>(value: T): T {
  values.push(value);
  return value;
}

function SearchProbe() {
  capture(useSearch());
  return null;
}

function DatePinnedProbe() {
  capture(useDatePinned());
  return null;
}

function InvoiceNavigationProbe() {
  capture(useInvoiceNavigation());
  return null;
}

function searchTree() {
  return (
    <SearchProvider>
      <SearchProbe />
    </SearchProvider>
  );
}

function datePinnedTree() {
  return (
    <DatePinnedProvider>
      <DatePinnedProbe />
    </DatePinnedProvider>
  );
}

function invoiceNavigationTree() {
  return (
    <InvoiceNavigationProvider>
      <InvoiceNavigationProbe />
    </InvoiceNavigationProvider>
  );
}

function expectStableValue(tree: () => ReactNode) {
  const view = render(tree());
  const before = values.at(-1);

  view.rerender(tree());

  expect(values.at(-1)).toBe(before);
}

describe('стабильность значения контекстов', () => {
  beforeEach(() => {
    values.length = 0;
  });

  it('SearchProvider сохраняет ссылку на value при повторном рендере', () => {
    expectStableValue(searchTree);
  });

  it('DatePinnedProvider сохраняет ссылку на value при повторном рендере', () => {
    expectStableValue(datePinnedTree);
  });

  it('InvoiceNavigationProvider сохраняет ссылку на value при повторном рендере', () => {
    expectStableValue(invoiceNavigationTree);
  });
});
