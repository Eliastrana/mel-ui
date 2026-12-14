// types/aktiviteter.ts

export interface Recurrence {
  frequency: string; // 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
  interval?: number;
  count?: number;
  until?: string;
  byWeekDay?: string[]; // e.g. ["MO", "WE"]
}

export interface Aktiviteter {
  _id: string;
  title: string;
  description?: string;
  date: string; // Base date/time
  endTime?: string; // End date/time
  isRecurring?: boolean; // True if it repeats
  recurrence?: Recurrence;
  location?: string;
  imageUrl?: string;
  /** Ticket sales (set on the event in Sanity). */
  ticketsEnabled?: boolean;
  ticketPrice?: number;
  ticketCapacity?: number;
  ticketShowCounts?: boolean;
  ticketTypes?: { name: string; price: number }[];
}
