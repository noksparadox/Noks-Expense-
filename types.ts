
export type TransactionType = 'INCOME' | 'EXPENSE';
export type PaymentMethod = 'ONLINE' | 'CASH';

export interface Transaction {
  id: string;
  type: TransactionType;
  paymentMethod: PaymentMethod;
  amount: number;
  category: string;
  description: string;
  date: string;
  receiptImage?: string; // base64
}

export interface UserCategories {
  income: string[];
  expense: string[];
}

export interface DailyTotal {
  date: string;
  income: number;
  expense: number;
}

export interface CategoryTotal {
  name: string;
  value: number;
}
