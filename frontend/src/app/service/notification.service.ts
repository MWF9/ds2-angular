import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'info';

export interface Notification {
  id: number;
  type: NotificationType;
  text: string;
}

/** Holds the toast messages shown by AlertComponent. Messages disappear after a few seconds. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly notifications = signal<Notification[]>([]);
  private nextId = 1;

  success(text: string): void {
    this.show('success', text);
  }

  error(text: string): void {
    this.show('error', text);
  }

  info(text: string): void {
    this.show('info', text);
  }

  dismiss(id: number): void {
    this.notifications.update((list) => list.filter((n) => n.id !== id));
  }

  private show(type: NotificationType, text: string): void {
    const id = this.nextId++;
    this.notifications.update((list) => [...list, { id, type, text }]);
    setTimeout(() => this.dismiss(id), type === 'error' ? 7000 : 4000);
  }
}
