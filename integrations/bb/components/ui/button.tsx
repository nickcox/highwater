// Styles adapted from bb 0.49.0's plugin scaffold (SDK 0.6.132).
import * as React from 'react';

const base =
  'inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md text-xs font-medium transition-colors duration-150 ' +
  'hover:duration-0 hover:bg-state-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ' +
  'disabled:pointer-events-none disabled:opacity-50 ' +
  '[&_[data-icon-root]]:pointer-events-none [&_[data-icon-root]]:size-4 [&_[data-icon-root]]:shrink-0';

const compact =
  'h-auto px-1 py-0.5 ' +
  'aria-pressed:bg-state-active aria-pressed:text-foreground aria-pressed:hover:bg-state-active ' +
  'data-[state=open]:bg-state-active data-[state=open]:text-foreground data-[state=open]:hover:bg-state-active';

const appearances = {
  status: `${compact} min-w-0 justify-start`,
  summary: `${compact} justify-center shrink-0 tabular-nums`,
  retry: 'h-8 px-3 justify-center border border-input bg-transparent',
};

type ButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'className'> & {
  appearance: keyof typeof appearances;
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ appearance, ...props }, ref) => (
    <button {...props} ref={ref} className={`${base} ${appearances[appearance]}`} />
  ),
);
Button.displayName = 'Button';
