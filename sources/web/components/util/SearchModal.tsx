// components/SearchModal.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchResult {
  _id: string;
  title: string;
  kategori: {
    _id: string;
    title: string;
    slug: string;
  };
  description?: string;
  ingress?: string; // For lokalinfo
  excerpt?: string; // For nyhet
  url: string;
  image?: string; // For locations and lokalinfo
  mainImage?: string; // For nyhet
  _type?: "nyhet" | "location" | "lokalinfo"; // To differentiate result types
}

export default function SearchModal({ open, onClose }: SearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (query.trim() === "") {
      setResults([]);
      return;
    }

    debounceRef.current = setTimeout(() => {
      const fetchData = async () => {
        setIsLoading(true);
        try {
          const res = await fetch(
            `/api/search?query=${encodeURIComponent(query)}`,
          );
          if (res.ok) {
            const data = await res.json();
            setResults(data.results);
          } else {
            console.error("Error fetching search results");
            setResults([]);
          }
        } catch (error) {
          console.error("Fetch error:", error);
          setResults([]);
        } finally {
          setIsLoading(false);
        }
      };

      fetchData();
    }, 300); // 300ms debounce delay

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query]);

  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      // Check if the target is an input, textarea, or a contenteditable element
      const isInputActive =
        ["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName) ||
        (e.target as HTMLElement).isContentEditable;
      if (isInputActive) return;

      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault(); // Prevent default browser behavior (like Chrome's Ctrl+K search)
        if (open) {
          onClose(); // Close modal if it's already open
        } else {
          // Custom logic to open the modal (for example, toggle a state in the parent component)
          const openEvent = new CustomEvent("open-search-modal");
          document.dispatchEvent(openEvent);
        }
      }
    };

    document.addEventListener("keydown", handleKeydown, { passive: false });
    return () => document.removeEventListener("keydown", handleKeydown);
  }, [open, onClose]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    }
    if (e.key === "Enter" && results.length > 0 && results[0].url) {
      window.location.href = results[0].url;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
      onClick={onClose}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-modal-title"
    >
      <div
        className="relative bg-white/70 dark:bg-[#0f2f2d] rounded-lg shadow-lg w-full max-w-2xl p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute top-2 right-4 text-2xl text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 focus:outline-none"
          onClick={onClose}
          aria-label="Close search modal"
        >
          &times;
        </button>

        <input
          ref={inputRef}
          type="text"
          id="search-modal-title"
          placeholder="Ka e da du leita etter?!"
          className="w-full p-2 mb-4 rounded-full bg-gray-200 dark:bg-[#1b403c] dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 mt-6"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
          aria-label="Search input"
        />

        {isLoading ? (
          <div className="text-center text-gray-500">Loading...</div>
        ) : (
          <div className="max-h-64 overflow-auto space-y-2">
            {results.length === 0 && query.trim() !== "" ? (
              <div className="text-sm text-gray-500">
                Ingen resultater funnet
              </div>
            ) : (
              results.map((item: SearchResult, index) => {
                const description =
                  item._type === "lokalinfo"
                    ? item.ingress
                    : item._type === "nyhet"
                      ? item.excerpt
                      : item.description;

                const content = (
                  <div
                    className={`flex items-center p-2 rounded ${index === 0 ? "bg-gray-100 dark:bg-[#1b403c]" : "hover:bg-gray-100 dark:hover:bg-[#1b403c]"} transition-colors duration-200`}
                  >
                    {(item.mainImage || item.image) && (
                      <img
                        src={item.mainImage || item.image}
                        alt={item.title}
                        className="w-20 h-20 object-cover rounded"
                      />
                    )}
                    <div className="ml-4">
                      <h3 className="font-medium text-lg text-gray-800 dark:text-gray-200">
                        {item.title}
                        <span className="ml-2 text-xs text-blue-500 uppercase">
                          {item._type === "nyhet" && "Nyhet"}
                          {item._type === "location" && "Turisme"}
                          {item._type === "lokalinfo" && "Lokalinfo"}
                        </span>
                      </h3>
                      {description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {description.length > 100
                            ? `${description.substring(0, 100)}...`
                            : description}
                        </p>
                      )}
                    </div>
                  </div>
                );

                // Guard against null or missing URL
                if (item.url) {
                  return (
                    <Link key={item._id} href={item.url} onClick={onClose}>
                      {content}
                    </Link>
                  );
                } else {
                  return <div key={item._id}>{content}</div>;
                }
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
