import { afterEach, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/svelte';
import { report } from '../../testing/home';
import CoverageDetails from './CoverageDetails.svelte';

afterEach(cleanup);

it.each([
  [0, 0, 'Prompts', '0'],
  [131, 0, 'Prompts', '131'],
  [131, 1, 'Known prompts', '131'],
  [0, 1, 'Prompts', 'Prompt data missing'],
] as const)(
  'shows %i prompts with %i sessions missing prompt data',
  (prompts, missing, label, count) => {
    const figures = structuredClone(report().figures);
    figures.prompts = prompts;
    figures.missing = { calls: 1, prompts: missing };
    Object.assign(figures.details, { calls: 2, combinedEntries: 1, failedPlaceholders: 1 });
    const { container } = render(CoverageDetails, { props: { figures } });
    const lists = container.querySelectorAll('dl');
    const labels = (index: number) =>
      Array.from(lists[index].querySelectorAll('dt'), (dt) => dt.firstChild?.textContent?.trim());
    expect(labels(0)).toEqual([
      'Active sessions',
      label,
      'Cost per prompt',
      'Model calls',
      'Combined entries',
      'Failed attempts',
      'Sessions missing calls',
      ...(missing ? ['Sessions missing prompts'] : []),
    ]);
    expect(lists[0].querySelectorAll('dd')[1].textContent).toBe(count);
    expect(labels(1)).toEqual(['Cost (USD)', 'Priced calls']);
    expect(labels(2)).toEqual(['Tokens', 'Input', 'Output', 'Calls included']);
    expect(labels(3)).toEqual(['Cache-read share', 'Input', 'Cache reads', 'Calls included']);
  },
);
