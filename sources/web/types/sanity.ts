// types/sanity.ts

import { TypedObject } from "@portabletext/types";

export interface Kategori {
  _id: string;
  title: string;
  slug: string;
}

export interface SanityImage {
  _type: string;
  asset: {
    _ref: string;
    _type: string;
  };
  hotspot?: any;
}

export interface Location {
  _id: string; // Ensure _id is included
  title: string;
  slug?: {
    _type: "slug";
    current: string;
  };
  description?: string;
  address?: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  link?: string;
  _type?: "location";
  latitude?: number;

  longitude?: number;
  image: SanityImage;
  kategori: Kategori | null; // Allow null initially
}

export interface Nyhet {
  _id: string;
  title: string;
  slug: {
    current: string;
  };
  mainImage?: any;
  kategori: string;
  journalist: {
    name: string;
    bio: string;
    image: any;
  };
  publishedAt: string;
  excerpt: string;
  body: any[];
}

export interface Journalist {
  _id: string;
  name: string;
  slug: string;
  image: SanityImage;
  email: string;
  phone: string;
  bio: string;
}

export interface Lokalinfo {
  _id: string;
  title: string;
  ingress: string;
  slug: string;
  body: TypedObject[]; // Update to match PortableText expectations
  image: SanityImage; // Update to use the SanityImage type
  kategori: { title: string } | null; // Allow null for category
  link?: string; // Optional link
  contactPerson?: {
    name: string;
    phone: string;
    email: string;
    description: string;
  };
}
