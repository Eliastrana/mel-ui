// components/lokasjoner/types.ts
export type LocationCardData = {
  _id: string;
  title: string;
  slug?: string | null;
  description?: string;
  imageUrl?: string | null;
  kategori?: { _id?: string; title?: string; slug?: any } | null;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  link?: string;
};
