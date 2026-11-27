import { useEffect } from 'react';
import { AppState } from 'react-native';

import { todayISO } from '@/lib/dates';
import { onReportedError } from '@/lib/monitoring';
import { useAppDispatch } from '@/store/hooks';

import { appForeground, errorNoted } from '../review-slice';

/**
 * Counts the days and sessions Talino is opened, and the errors it reports, for the rating rules. Mounted once with the other
 * hosts.
 */
export function ReviewTracker() {
  const dispatch = useAppDispatch();
  useEffect(() => {
    const opened = () => dispatch(appForeground({ today: todayISO(), now: Date.now() }));
    opened();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') opened();
    });
    const stopErrors = onReportedError(() => dispatch(errorNoted(todayISO())));
    return () => {
      subscription.remove();
      stopErrors();
    };
  }, [dispatch]);
  return null;
}
