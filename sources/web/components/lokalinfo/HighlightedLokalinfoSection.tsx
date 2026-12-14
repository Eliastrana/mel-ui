// components/lokalinfo/HighlightedLokalinfoSection.tsx
import Link from "next/link";
import sanityClient from "@/SanityClient";
import { HIGHLIGHTED_LOKALINFO_QUERY } from "@/sanity/queries/lokalinfo";
import LokalinfoCard, { LokalinfoCardData } from "./LokalinfoCard";

type Highlighted = {
  title: string;
  displayComponent: "grid" | "list" | "carousel";
  lokalinfoEntries: LokalinfoCardData[];
};

export default async function HighlightedLokalinfoSection() {
  const data = await sanityClient.fetch<Highlighted>(
    HIGHLIGHTED_LOKALINFO_QUERY,
  );
  if (!data) return null;

  const { title, displayComponent, lokalinfoEntries } = data;

  const wrapper =
    displayComponent === "carousel"
      ? "flex overflow-x-auto gap-4 p-4"
      : displayComponent === "list"
        ? "grid grid-cols-1 gap-4 p-4"
        : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-4";

  return (
    <section>
      <div className="flex justify-between items-center">
        <h2 className="md:text-6xl text-4xl p-4">{title}</h2>
        <Link
          href="/lokalinfo"
          className="text-gray-600 dark:text-gray-300 p-4 hover:underline"
        >
          All lokalinfo
        </Link>
      </div>

      <div className={wrapper}>
        {lokalinfoEntries.map((entry) => (
          <div
            key={entry._id}
            className={displayComponent === "carousel" ? "flex-none w-64" : ""}
          >
            <LokalinfoCard item={entry} />
          </div>
        ))}
      </div>
    </section>
  );
}
