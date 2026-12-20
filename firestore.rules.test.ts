/**
 * Security test specification runner verifying the Dirty Dozen payloads
 * against firestore.rules using @firebase/rules-unit-testing (run separately
 * with the Firebase Emulator Suite when installed).
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Identity Spoofing on Profile Create', path: '/users/userA', expect: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-Tenant Read', path: '/users/userB/dailyLogs/2026-12-19', expect: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-Tenant List Scraping', path: '/users/userB/workouts', expect: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field Injection (isAdmin: true)', path: '/users/userA/workouts/w1', expect: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unverified Email Write', path: '/users/userA/meals/m1', expect: 'PERMISSION_DENIED' },
  { id: 6, name: 'Immutable ownerId Tampering', path: '/users/userA/workouts/w1', expect: 'PERMISSION_DENIED' },
  { id: 7, name: 'Client Timestamp Forgery', path: '/users/userA/dailyLogs/2026-12-19', expect: 'PERMISSION_DENIED' },
  { id: 8, name: 'Invalid Document ID Poisoning (>128 chars)', path: '/users/userA/workouts/' + 'a'.repeat(200), expect: 'PERMISSION_DENIED' },
  { id: 9, name: 'Value Poisoning (steps > 200000)', path: '/users/userA/dailyLogs/2026-12-19', expect: 'PERMISSION_DENIED' },
  { id: 10, name: 'Invalid Enum Category', path: '/users/userA/workouts/w2', expect: 'PERMISSION_DENIED' },
  { id: 11, name: 'Orphaned Subcollection Write', path: '/users/userNew/meals/m1', expect: 'PERMISSION_DENIED' },
  { id: 12, name: 'DailyLog Date Key Mismatch', path: '/users/userA/dailyLogs/2026-12-19', expect: 'PERMISSION_DENIED' },
] as const;
