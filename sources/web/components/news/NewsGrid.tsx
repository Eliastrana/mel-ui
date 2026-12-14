import NewsCard, { NewsCardData } from "./NewsCard";

export default function NewsGrid({
  items,
  clamp = 100,
  columns = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
}: {
  items: NewsCardData[];
  clamp?: number;
  columns?: string;
}) {
  return (
    <div className={`grid ${columns} gap-8 auto-rows-fr`}>
      {items.map((n) => (
        <NewsCard key={n._id} nyhet={n} clamp={clamp} />
      ))}
    </div>
  );
}
