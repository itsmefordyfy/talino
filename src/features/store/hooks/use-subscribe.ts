import { useState } from 'react';

import { useIsOnline } from '@/hooks/use-is-online';
import { useLocalized } from '@/hooks/use-strings';
import { track } from '@/lib/analytics';
import { successFeedback } from '@/lib/haptics';
import { reportError } from '@/lib/monitoring';

import { useCustomerInfo, usePurchase, useRefreshCustomerInfo, useRestorePurchases, useStoreItems } from '../api/queries';
import { OFFERING_ID } from '../lib/catalog';
import { sortPlans } from '../lib/plans';
import { storeStrings } from '../strings';
import { codeSuffix, failedAfterPayment } from '../lib/purchase-failure';
import { PurchaseCancelledError, PurchaseFailedError, PurchasePendingError, StoreUnavailableError, type CustomerInfo } from '../types';
import { useAccess } from './use-access';

export type SubscribeMessage = { tone: 'success' | 'warning' | 'info'; text: string };

/**
 * Choosing a plan, buying it and restoring, shared by the paywall screen and the paywall step of onboarding so a purchase behaves
 * the same wherever it starts. `onPurchased` runs only once the store has answered with a purchase (a cancelled sheet is silent);
 * what happens next (closing a sheet, moving to the next step) is the caller's.
 */
export function useSubscribe({ onPurchased }: { onPurchased: (info: CustomerInfo) => void }) {
  const strings = useLocalized(storeStrings);
  const items = useStoreItems(OFFERING_ID);
  const customer = useCustomerInfo();
  const online = useIsOnline();
  const access = useAccess();
  const purchase = usePurchase();
  const restore = useRestorePurchases();
  const refresh = useRefreshCustomerInfo();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState<SubscribeMessage | null>(null);

  const plans = sortPlans(items.data ?? []);
  // Yearly is first once sorted, so it is what is chosen until the learner picks another.
  const selected = plans.find((plan) => plan.productId === selectedId) ?? plans[0] ?? null;
  const unavailable = items.error instanceof StoreUnavailableError;
  const busy = purchase.isPending || restore.isPending;

  const subscribe = async () => {
    if (!selected) return;
    setMessage(null);
    const packageType = selected.kind;
    track('purchase_started', { package_type: packageType });
    try {
      const info = await purchase.mutateAsync(selected);
      track('purchase_completed', { package_type: packageType });
      successFeedback();
      onPurchased(info);
    } catch (error) {
      if (error instanceof PurchaseCancelledError) {
        track('purchase_cancelled', { package_type: packageType });
        return;
      }
      if (error instanceof PurchasePendingError) {
        track('purchase_pending', { package_type: packageType });
        setMessage({ tone: 'info', text: strings.pending });
      } else {
        reportError(error, 'purchases', { step: 'subscribe' });
        const code = error instanceof PurchaseFailedError ? error.code : null;
        // The store may have taken the payment and only RevenueCat's check failed: ask again before saying it didn't work.
        const recovered = await recoverPurchase(code);
        if (recovered?.allAccess) {
          track('purchase_completed', { package_type: packageType });
          successFeedback();
          onPurchased(recovered);
          return;
        }
        track('purchase_failed', { package_type: packageType });
        setMessage({ tone: 'warning', text: `${strings.failed}${codeSuffix(code)}` });
      }
    }
  };

  /** The customer's purchases as RevenueCat knows them now, or null when it still can't be reached. Never opens a sign-in. */
  const recoverPurchase = async (code: string | null): Promise<CustomerInfo | null> => {
    try {
      return failedAfterPayment(code) ? await restore.mutateAsync() : await refresh.mutateAsync();
    } catch {
      return null;
    }
  };

  const doRestore = async () => {
    setMessage(null);
    try {
      const info = await restore.mutateAsync();
      track('purchases_restored', { found: info.entitlements.length > 0 });
      setMessage(info.entitlements.length > 0 ? { tone: 'success', text: strings.restored } : { tone: 'info', text: strings.nothingToRestore });
    } catch (error) {
      setMessage({ tone: 'warning', text: error instanceof StoreUnavailableError ? strings.unavailable : strings.loadError });
    }
  };

  return { items, customer, online, access, purchase, restore, plans, selected, select: setSelectedId, unavailable, busy, message, setMessage, subscribe, doRestore };
}
