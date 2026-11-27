/**
 * What a failed purchase tells the app. RevenueCat's numeric error codes (react-native-purchases `PURCHASES_ERROR_CODE`) are kept as plain
 * strings here so this file stays free of the SDK and testable.
 *
 * App Review (2.1(b), 19 Nov 2026) saw "The purchase didn't go through" after signing in to the sandbox and nothing more: every failure
 * looked the same and the code was never shown. Two things follow from that.
 */

/**
 * Codes that arrive AFTER the store took the payment: the receipt couldn't be checked (invalid, missing), RevenueCat's servers couldn't be
 * reached or answered oddly (network, offline, backend, unexpected response). The purchase may well have worked, so the app asks
 * RevenueCat again (a restore only re-posts the receipt already on the phone, it never opens a sign-in) before telling anyone it failed.
 */
const AFTER_PAYMENT_CODES: ReadonlySet<string> = new Set(['8', '9', '10', '12', '16', '35']);

export function failedAfterPayment(code: string | null | undefined): boolean {
  return code != null && AFTER_PAYMENT_CODES.has(code);
}

/** " (error 8)" for the end of the message, so a reviewer or the owner can tell failures apart; nothing when there is no code. */
export function codeSuffix(code: string | null | undefined): string {
  return code ? ` (error ${code})` : '';
}
