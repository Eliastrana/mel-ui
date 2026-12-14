// types/DateSpan.ts
export interface DateSpan {
  _id: string;
  title: string;
  description?: string;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  imageUrl?: string;
}
