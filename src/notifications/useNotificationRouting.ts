import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { reminderTarget } from './routing';

/**
 * Deep-links tapped reminders (also handles the tap that cold-started the app).
 * Mount once inside the navigator tree (e.g. in the root layout).
 */
let coldStartHandled = false;

export function useNotificationRouting(): void {
  useEffect(() => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const target = reminderTarget(response.notification.request.content.data);
      if (target) router.push(target);
    };
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    if (!coldStartHandled) {
      coldStartHandled = true;
      Notifications.getLastNotificationResponseAsync()
        .then(open)
        .catch(() => undefined);
    }
    return () => sub.remove();
  }, []);
}
