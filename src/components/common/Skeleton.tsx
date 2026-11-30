// src/components/common/Skeleton.tsx
// Skeleton loading placeholder.

import React from 'react';

export interface SkeletonProps {
  className?: string;
  rounded?: 'sm' | 'md' | 'lg';
}

export function Skeleton({ className = '', rounded = 'md' }: SkeletonProps) {
  const radius = rounded === 'sm' ? 'rounded-sm' : rounded === 'lg' ? 'rounded-lg' : 'rounded-md';
  return <div className={`animate-pulse bg-bg-hover ${radius} ${className}`} />;
}

export default Skeleton;
