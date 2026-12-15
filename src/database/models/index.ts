// Cada feature es dueño de su modelo; aquí solo se re-exportan para sync() y associations().
export * from '@/features/products/database/Product';
export * from '@/features/users/database/User';
export * from '@/features/users/database/UserSettings';
export * from '@/features/attendance/database/Punch';
export * from '@/features/attendance/database/ManualEntry';
export * from '@/features/holidays/database/Holiday';
export * from './Migration';
