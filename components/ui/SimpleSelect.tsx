'use client';

import React from 'react';
import Select, { SelectOption } from './Select';
import { cn } from '@/lib/utils';

interface SimpleSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  compact?: boolean;
}

/**
 * A simplified version of Select for inline use without labels
 */
export default function SimpleSelect({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  disabled = false,
  className = '',
  compact = false,
}: SimpleSelectProps) {
  return (
    <Select
      value={value}
      onChange={onChange}
      options={options}
      placeholder={placeholder}
      disabled={disabled}
      className={cn(
        compact && 'py-1 text-sm',
        className
      )}
    />
  );
}