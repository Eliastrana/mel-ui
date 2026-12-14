"use client";

import React, { useMemo, useState } from "react";
import LokalinfoCard, {
  LokalinfoCardData,
} from "@/components/lokalinfo/LokalinfoCard";

type Props = {
  lokalinfoList: LokalinfoCardData[];
};

const LokalinfoDisplayer: React.FC<Props> = ({ lokalinfoList }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of lokalinfoList) {
      const title = item.kategori?.title;
      if (title) set.add(title);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "nb"));
  }, [lokalinfoList]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return lokalinfoList.filter((item) => {
      const titleMatch = item.title.toLowerCase().includes(q);
      const categoryMatch = selectedCategory
        ? item.kategori?.title === selectedCategory
        : true;
      return titleMatch && categoryMatch;
    });
  }, [lokalinfoList, searchTerm, selectedCategory]);

  const groupedByCategory = useMemo(() => {
    return filtered.reduce<Record<string, LokalinfoCardData[]>>((acc, item) => {
      const category = item.kategori?.title || "Ukjent kategori";
      (acc[category] ??= []).push(item);
      return acc;
    }, {});
  }, [filtered]);

  return (
      <div className="container mx-auto px-4 pt-28 pb-16 md:pt-36">
        <h1 className="md:text-8xl text-6xl mb-6">Lokalinfo</h1>

        {/* Search */}
        <div className="mb-8">
          <input
              type="text"
              placeholder="Søk etter navn eller kategori..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full md:w-1/2 p-2 bg-transparent border-b dark:border-b-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          <button
              type="button"
              className={`flex-[1_1_9.5rem] md:flex-none px-4 py-2 rounded-lg whitespace-nowrap ${
                  selectedCategory === null
                      ? "bg-[#0e6b63] text-white dark:bg-white dark:text-black"
                      : "bg-gray-200 text-gray-700 dark:bg-[#0f2f2d] dark:text-gray-200"
              }`}
              onClick={() => setSelectedCategory(null)}
          >
            Alle
          </button>

          {categories.map((category) => (
              <button
                  key={category}
                  type="button"
                  className={`flex-[1_1_9.5rem] md:flex-none px-4 py-2 rounded-lg whitespace-nowrap ${
                      selectedCategory === category
                          ? "bg-[#0e6b63] text-white dark:bg-white dark:text-black"
                          : "bg-gray-200 text-gray-700 dark:bg-[#0f2f2d] dark:text-gray-200"
                  }`}
                  onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
          ))}

        </div>


        {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center mt-20">
              <h2 className="mt-40 text-3xl mb-40">Ingen resultater funnet</h2>
            </div>
        ) : (
            Object.entries(groupedByCategory)
                .sort(([a], [b]) => a.localeCompare(b, "nb"))
                .map(([category, items]) => (
                    <section key={category} className="mb-12">
                      <h2 className="text-3xl mb-4">{category}</h2>

                      <div className="grid md:grid-cols-4 sm:grid-cols-2 grid-cols-1 gap-6 auto-rows-fr items-stretch">
                        {items.map((item, index) => (
                            <div
                                key={item.slug ?? item._id}
                                className="h-full"
                                data-aos="fade-up"
                                data-aos-delay={`${index * 100}`}
                                data-aos-duration="800"
                                data-aos-easing="ease-in-out"
                            >
                              <LokalinfoCard item={item}/>
                            </div>
                        ))}
                      </div>
                    </section>
                ))
        )}
      </div>
  );
};

export default LokalinfoDisplayer;
