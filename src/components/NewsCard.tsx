import { cardSurface, cn, focusRing } from "../utils/cn";
import { useLink } from "../utils/link";
import { Avatar } from "./Avatar";
import { Tag } from "./Badge";

export type NewsCardProps = {
  title: string;
  href: string;
  date: string;
  category?: string;
  excerpt?: string;
  image?: string;
  imageAlt?: string;
  author?: { name: string; image?: string };
  /** `compact` is the row with a small picture. */
  variant?: "default" | "compact";
};

export function NewsCard({ title, href, date, category, excerpt, image, imageAlt = "", author, variant = "default" }: NewsCardProps) {
  const Link = useLink();
  const meta = (
    <span className="flex items-center gap-2">
      {category ? <Tag>{category}</Tag> : null}
      <span className="text-xs font-semibold">{date}</span>
    </span>
  );

  if (variant === "compact") {
    return (
      <Link href={href} className={cn("flex items-center gap-3 rounded-[20px] bg-mel-surface p-3.5 transition hover:bg-mel-inset", focusRing)}>
        {image ? <img src={image} alt={imageAlt} className="h-16 w-16 shrink-0 rounded-xl object-cover" /> : <span className="h-16 w-16 shrink-0 rounded-xl bg-mel-soft" />}
        <span className="min-w-0 flex-1 space-y-1">
          {meta}
          <span className="line-clamp-3 text-[17px] font-semibold leading-snug">{title}</span>
        </span>
      </Link>
    );
  }

  return (
    <Link href={href} className={cn(cardSurface, "group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-float", focusRing)}>
      {image ? (
        <span className="block aspect-[16/10] overflow-hidden bg-mel-inset">
          <img src={image} alt={imageAlt} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        </span>
      ) : null}
      <span className="flex flex-1 flex-col gap-1.5 p-[18px]">
        {meta}
        <span className="line-clamp-3 text-xl font-bold leading-snug tracking-tight">{title}</span>
        {excerpt ? <span className="line-clamp-2 text-[15px] font-medium leading-snug">{excerpt}</span> : null}
        {author ? (
          <span className="mt-auto flex items-center gap-2 pt-2">
            <Avatar name={author.name} src={author.image} size="sm" />
            <span className="text-sm font-semibold">{author.name}</span>
          </span>
        ) : null}
      </span>
    </Link>
  );
}
