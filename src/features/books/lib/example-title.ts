import type { Example } from '@/lib/db';

export function exampleTitle({ label, order }: Example): string {
  return label || `Example ${order + 1}`;
}
