import { addDays } from './dates';
import type { Notice } from './types';

export const isNewNotice = (n: Notice, seenAt: string, day: string) =>
  n.created_at > seenAt && n.day >= addDays(day, -14);
