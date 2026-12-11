'use client';

import * as React from 'react';

type SwitchProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> & {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

export const Switch = ({ checked, onCheckedChange, ...props }: SwitchProps) => {
  return (
    <input
      type="checkbox"
      role="switch"
      checked={Boolean(checked)}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      {...props}
    />
  );
};
