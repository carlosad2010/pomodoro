export type NotificationPermissionState = NotificationPermission | 'unsupported';

export function notificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return window.Notification.permission;
}

/** Pide permiso de notificaciones. Debe llamarse desde un gesto del usuario (botón). */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

/** Muestra una notificación del sistema solo si hay permiso concedido. */
export function showSystemNotification(title: string, body: string): boolean {
  if (notificationPermission() !== 'granted') return false;
  try {
    new window.Notification(title, { body });
    return true;
  } catch {
    return false;
  }
}
