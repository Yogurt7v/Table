import { render } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { describe, expect, it } from 'vitest';
import { LoadingSkeleton } from './LoadingSkeleton';

const countSkeletons = () => document.querySelectorAll('.mantine-Skeleton-root').length;

function renderSkeleton(ui: React.ReactNode) {
  return render(<MantineProvider>{ui}</MantineProvider>);
}

describe('LoadingSkeleton', () => {
  it('по умолчанию рисует три строковых скелетона', () => {
    renderSkeleton(<LoadingSkeleton />);
    expect(countSkeletons()).toBe(3);
  });

  it('учитывает переданное число строк', () => {
    renderSkeleton(<LoadingSkeleton lines={5} />);
    expect(countSkeletons()).toBe(5);
  });

  it('variant="inline" рендерит одну короткую полосу', () => {
    renderSkeleton(<LoadingSkeleton variant="inline" />);
    expect(countSkeletons()).toBe(1);
  });

  it('variant="table" рендерит шапку и четыре строки', () => {
    renderSkeleton(<LoadingSkeleton variant="table" />);
    expect(countSkeletons()).toBe(5);
  });

  it('variant="cards" с lines=2 рендерит две карточки', () => {
    renderSkeleton(<LoadingSkeleton variant="cards" lines={2} />);
    expect(countSkeletons()).toBe(2);
  });

  it('variant="page" рендерит шапку и два блока', () => {
    renderSkeleton(<LoadingSkeleton variant="page" />);
    expect(countSkeletons()).toBe(3);
  });

  it('не рендерит спиннер Mantine', () => {
    renderSkeleton(<LoadingSkeleton variant="page" />);
    expect(document.querySelector('.mantine-Loader-root')).toBeNull();
  });
});
