import { tick } from 'svelte';

// Testing Library's rerender replaces the entire props object. Use individual
// prop updates when a test needs to check which work an update triggers.
export function reactiveTestProps<Props extends object>(initial: Props) {
  const props = $state({ ...initial });
  return {
    props,
    async update(next: Partial<Props>) {
      Object.assign(props, next);
      await tick();
    },
  };
}
