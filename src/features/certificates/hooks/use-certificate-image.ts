import * as Sharing from 'expo-sharing';
import { useRef, type ComponentRef } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { reportError } from '@/lib/monitoring';

/**
 * The certificate as a PNG: attach the returned ref (first) to the view that wraps the card (with `collapsable={false}`), call the returned function (second), and the share
 * sheet offers Save Image, Files and the rest. Resolves false when the picture couldn't be made (a build made before
 * `react-native-view-shot` was added has no native part, so this fails there until the app is rebuilt).
 */
export function useCertificateImage(title: string) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const share = async (): Promise<boolean> => {
    try {
      const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: title });
      return true;
    } catch (error) {
      reportError(error, 'certificates', { step: 'png' });
      return false;
    }
  };
  return [ref, share] as const;
}
