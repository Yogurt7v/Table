import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CollapsedObjectsProvider, useCollapsedObjects } from './CollapsedObjectsContext';

function Probe() {
  const { isCollapsed, toggle } = useCollapsedObjects();
  return (
    <div>
      <span data-testid="is-collapsed">{String(isCollapsed('ao1'))}</span>
      <button type="button" onClick={() => toggle('ao1')}>
        Свернуть ao1
      </button>
    </div>
  );
}

function provider(orgId: string) {
  return (
    <CollapsedObjectsProvider orgId={orgId} objectIds={['ao1']}>
      <Probe />
    </CollapsedObjectsProvider>
  );
}

describe('CollapsedObjectsProvider', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('при смене orgId берёт состояние из localStorage новой организации', async () => {
    const user = userEvent.setup();
    const view = render(provider('org1'));

    await user.click(screen.getByRole('button', { name: 'Свернуть ao1' }));
    expect(screen.getByTestId('is-collapsed')).toHaveTextContent('true');
    expect(JSON.parse(localStorage.getItem('collapsed-objects:org1') ?? 'null')).toEqual(['ao1']);

    view.rerender(provider('org2'));

    expect(screen.getByTestId('is-collapsed')).toHaveTextContent('false');
    expect(localStorage.getItem('collapsed-objects:org2')).toBeNull();
  });
});
