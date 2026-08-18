import { describe, it, expect } from 'vitest';
import { NotificationManager } from '@/lib/engine/notificationManager';

describe('Persistent Notification Manager', () => {
  it('creates and fetches persistent alert notifications', async () => {
    const householdId = 'household-riyadh-01';
    const alert = await NotificationManager.createAlert(
      householdId,
      'LEAK',
      'Leak Detected',
      'Continuous flow rate recorded.'
    );

    expect(alert.id).toBeDefined();
    expect(alert.title).toBe('Leak Detected');
    expect(alert.type).toBe('LEAK');

    const alerts = await NotificationManager.getAlerts(householdId);
    expect(alerts.length).toBeGreaterThan(0);
  });
});
