import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** 合并 Tailwind 类名，后续接入 shadcn/ui 组件时复用 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
