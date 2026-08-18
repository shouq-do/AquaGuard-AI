/**
 * Persistent Notification & Alert Manager for Saon AI
 * Saves alert notifications for leak signals and severe anomalies.
 */

import { db } from '@/lib/db/client';
import { env } from '@/lib/env';

export interface AlertNotification {
  id: string;
  householdId: string;
  type: 'LEAK' | 'ANOMALY' | 'SYSTEM';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

const memoryNotifications: AlertNotification[] = [];

export class NotificationManager {
  static async createAlert(
    householdId: string,
    type: 'LEAK' | 'ANOMALY' | 'SYSTEM',
    title: string,
    message: string
  ): Promise<AlertNotification> {
    if (process.env.DATABASE_URL) {
      try {
        const created = await db.notification.create({
          data: {
            householdId,
            userId: 'usr-system-admin',
            type: 'ANOMALY_ALERT',
            title,
            message,
            isRead: false,
          },
        });

        return {
          id: created.id,
          householdId: created.householdId,
          type,
          title: created.title,
          message: created.message,
          read: created.isRead,
          createdAt: created.createdAt.toISOString(),
        };
      } catch (err) {
        if (env.isProduction) {
          throw new Error('Database Error: Failed to save alert notification.');
        }
      }
    }

    const notif: AlertNotification = {
      id: `notif-${Date.now()}`,
      householdId,
      type,
      title,
      message,
      read: false,
      createdAt: new Date().toISOString(),
    };
    memoryNotifications.push(notif);
    return notif;
  }

  static async getAlerts(householdId: string): Promise<AlertNotification[]> {
    if (process.env.DATABASE_URL) {
      try {
        const list = await db.notification.findMany({
          where: { householdId },
          orderBy: { createdAt: 'desc' },
          take: 20,
        });

        return list.map((n) => ({
          id: n.id,
          householdId: n.householdId,
          type: 'SYSTEM',
          title: n.title,
          message: n.message,
          read: n.isRead,
          createdAt: n.createdAt.toISOString(),
        }));
      } catch (err) {
        if (env.isProduction) {
          throw new Error('Database Error: Failed to fetch notifications.');
        }
      }
    }

    return memoryNotifications.filter((n) => n.householdId === householdId);
  }
}
