import sanityClient from "@/SanityClient";
import { NEWS_LATEST_QUERY } from "@/sanity/queries/news";
import NewsGrid from "./NewsGrid";
import Link from "next/link";
import type { NewsCardData } from "./NewsCard";

export default async function NyheterSection({
                                                 limit = 3,
                                             }: {
    limit?: number;
}) {
    const nyheter = await sanityClient.fetch<NewsCardData[]>(
        NEWS_LATEST_QUERY,
        { limit }
    );

    return (
        <div className="container mx-auto px-4">
            <div className="flex items-center justify-between">
                <h2 className="text-4xl md:text-6xl mb-8 dark:text-white">Nyheter</h2>
                <Link
                    href="/nyheter"
                    className="text-gray-600 dark:text-gray-300 hover:underline"
                >
                    Alle nyheter
                </Link>
            </div>

            <NewsGrid
                items={nyheter}
                clamp={120}
                columns="grid-cols-1 md:grid-cols-3"
            />
        </div>
    );
}