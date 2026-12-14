import type { Meta } from "@storybook/react-native-web-vite";
import NewsCard from "@web/components/news/NewsCard";
import NewsGrid from "@web/components/news/NewsGrid";
import NyheterSection from "@web/components/news/NyheterSection";
import NewsArticleContent from "@web/components/news/NewsArticleContent";
import EventRefBlock from "@web/components/news/EventRefBlock";
import VideoGallery from "@web/components/news/VideoGallery";
import NewsViewTracker from "@web/components/news/NewsViewTracker";
import SanityPortableText from "@web/components/util/SanityPortableText";
import PollBlock from "@web/components/util/PollBlock";
import Comments from "@web/components/util/Comments";
import Reactions from "@web/components/util/Reactions";
import RSVPSection from "@web/components/util/RSPVSection";
import Calendarcomponent from "@web/components/calendar/Calendarcomponent";
import EventOccurrenceContent from "@web/components/calendar/EventOccurrenceContent";
import EventViewTracker from "@web/components/calendar/EventViewTracker";
import { Server } from "../server";
import { BODY, at, iso, news, newsList, photo, ymd } from "../demo";

export default { title: "Website/News and events", parameters: { platform: "web" } } satisfies Meta;

const article = { ...news, slug: { current: "sak-0" }, body: BODY, mainImage: { asset: { _ref: "img-0", _type: "reference" }, url: photo(0) }, journalist: { name: "Kari Nordmann", bio: "Skriver om øyene.", image: { url: photo(2) } } } as any;
const occurrence = { title: "Julekonsert i Meløy kirke", description: "Alle er velkomne.", location: "Meløya", imageUrl: photo(1), occurrenceDate: at(2), endTime: iso(2, 21) };

export const Card = { render: () => <div className="max-w-sm"><NewsCard nyhet={news as any} /></div> };
export const Grid = { render: () => <NewsGrid items={newsList as any} /> };
export const LatestSection = { render: () => <Server component={NyheterSection as any} /> };
export const Article = { render: () => <NewsArticleContent nyhet={article} trackView={false} /> };
export const EventInArticle = { render: () => <EventRefBlock event={{ _id: "a0", title: occurrence.title, date: iso(2), location: "Meløya", imageUrl: photo(1) } as any} /> };
export const Videos = { render: () => <VideoGallery title="Videoer" items={[{ _key: "1", _type: "video", title: "Sommer", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }] as any} /> };
export const ViewTracking = { render: () => <><NewsViewTracker slug="sak-0" title="Sak" /><p>Usynlig: registrerer at saken er lest.</p></> };
export const RichText = { render: () => <SanityPortableText {...({ value: BODY, blocks: BODY } as any)} /> };
export const Poll = { render: () => <PollBlock {...({ pollId: "p0", question: "Hvilken dag passer dugnaden?", options: [{ id: "a", label: "Lørdag" }, { id: "b", label: "Søndag" }] } as any)} /> };
export const CommentThread = { render: () => <Comments occurrenceId="a0" /> };
export const ReactionBar = { render: () => <Reactions occurrenceId="a0" /> };
export const SignUp = { render: () => <RSVPSection occurrenceId="a0" eventTitle="Julekonsert" /> };
export const Calendar = { render: () => <Calendarcomponent /> };
export const EventPage = { render: () => <EventOccurrenceContent eventId="a0" date={ymd(2)} occurrence={occurrence} trackView={false} /> };
export const EventTracking = { render: () => <><EventViewTracker occurrenceId="a0" eventId="a0" date={ymd(2)} title="Julekonsert" occurrenceDate={iso(2)} /><p>Usynlig: registrerer at arrangementet er sett.</p></> };
