// components/types.ts

import { PortableTextBlock } from "@portabletext/types";

export type Position =
  | "bottom-right"
  | "bottom-left"
  | "top-right"
  | "top-left";

export interface TextMessage {
  role: "user" | "assistant";
  content: string;
}

export interface SearchResult {
  _id: string;
  title: string;
  kategori: { _id: string; title: string; slug: string };
  description?: string;
  ingress?: string;
  excerpt?: string;
  latitude?: number;
  longitude?: number;
  url: string;
  image?: string;
  body?: PortableTextBlock[];
  mainImage?: string;
  _type?: "nyhet" | "location" | "lokalinfo";
}

export interface DatasetItem {
  _id: string;
  slug: string;
  title: string;
  kategori: {
    _id: string;
    title: string;
    slug: string;
  };
  description?: string;
  ingress?: string; // for lokalinfo
  excerpt?: string; // for nyhet
  url: string;
  image?: string; // for locations/lokalinfo
  mainImage?: string; // for nyhet
  _type?: "nyhet" | "location" | "lokalinfo";
}

export interface SearchResultsMessage {
  role: "assistant";
  results: SearchResult[];
}

export type Message = TextMessage | SearchResultsMessage;

export interface ChatbotWidgetProps {
  initialPosition?: Position;
}

export interface ChatWindowProps {
  open: boolean;
  messages: Message[];
  loading: boolean;
  input: string;
  onSend: () => void;
  onInputChange: (val: string) => void;
  onClose: () => void;
  onResultClick: (res: SearchResult) => void;
}

export interface SearchResultModalProps {
  result: SearchResult;
  open: boolean;
  onClose: () => void;
}
