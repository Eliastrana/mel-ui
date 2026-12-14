import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import React, { type ReactNode } from "react";
import { View } from "react-native";
import { ReduceMotion, ReducedMotionConfig } from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@app/components/auth/AuthProvider";
import WeatherHeader from "@app/components/home/WeatherHeader";
import QuizCard from "@app/components/home/QuizCard";
import NewsCard from "@app/components/news/NewsCard";
import Calendar from "@app/components/calendar/Calendar";
import QueueBadge from "@app/components/ferga/QueueBadge";
import KommunikasjonSheet from "@app/components/ferga/KommunikasjonSheet";
import { Pass } from "@app/components/tickets/TicketDrop";
import { Button } from "../src/components/Button";
import { Chip } from "../src/components/Chip";
import { Segmented } from "../src/components/Segmented";
import { Switch } from "../src/components/Switch";
import { State, nothing } from "./helpers";
import { iso, news, newsList, ymd } from "./demo";

const meta: Meta = { title: "Introduction", tags: ["!autodocs"], parameters: { layout: "fullscreen" } };
export default meta;

const ticket = { id: "t0", eventId: "a0", occurrenceId: "a0", title: "Julekonsert i Meløy kirke", date: ymd(2), startsAt: iso(2, 19), items: [{ type: "Voksen", qty: 2, price: 150 }], count: 2, price: 300, status: "valid", code: "DEMO-1234", holder: "Kari Nordmann" } as any;

/** Opens another page of this Storybook from inside the preview frame. */
const to = (id: string) => ({ href: `./?path=/story/${id}`, target: "_top" });

/** One square of the board. `app` squares keep the app's own light screen colour in both themes. */
function Tile({ area, label, story, app = false, zoom = 1, className = "", children }: { area: string; label: string; story: string; app?: boolean; zoom?: number; className?: string; children: ReactNode }) {
  return (
    <section aria-label={label} className={`bento-${area} group relative min-h-0 overflow-hidden rounded-3xl ring-1 ring-mel-line ${app ? "bg-[#F5F6F2] text-[#0F2F2D]" : "bg-mel-surface"} ${className}`}>
      <div className="absolute inset-0 overflow-hidden" style={{ fontFamily: app ? "system-ui" : undefined }}>
        <div style={{ zoom }}>{children}</div>
      </div>
      <a {...to(story)} className="absolute bottom-3 right-3 z-20 rounded-full bg-[#0F2F2D]/85 px-3 py-1.5 text-xs font-semibold text-white opacity-90 backdrop-blur transition hover:bg-[#0E6B63] group-hover:opacity-100">
        {label} →
      </a>
    </section>
  );
}

function Hero() {
  return (
    <section className="bento-mel flex min-h-0 flex-col items-center justify-center gap-4 overflow-auto rounded-3xl bg-[#0F2F2D] p-8 text-center text-white ring-1 ring-white/10">
      <h1 className="font-display text-6xl font-bold leading-none xl:text-7xl">mel-UI</h1>
      <p className="max-w-md text-base leading-relaxed xl:text-lg" style={{ color: "rgba(255,255,255,0.88)" }}>
        Every building block of the Meløya app and meloya.no in one place. The squares around this one are the real components: press them, swipe them, try them.
      </p>
      <nav aria-label="Sections" className="flex flex-wrap justify-center gap-2">
        {[["Design system", "design-system-actions-button--variants"], ["App", "app-home-and-news--hero"], ["Website", "website-news-and-events--card"]].map(([name, id]) => (
          <a key={name} {...to(id)} className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0F2F2D] transition hover:bg-[#D9ECE4]">{name}</a>
        ))}
      </nav>
      <p className="max-w-sm text-xs leading-relaxed" style={{ color: "rgba(255,255,255,0.62)" }}>Sea green, warm stone and Redaction for headings. All names, news and pictures here are made up. Theme and signed-in user are switched in the toolbar.</p>
    </section>
  );
}

function Board() {
  return (
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <AuthProvider>
        {/* Many parts appear at once here, so the app's fade-ins are switched off. */}
        <ReducedMotionConfig mode={ReduceMotion.Always} />
        <main className="bento">
          <Tile area="weather" label="Weather" story="app-home-and-news--weather" app zoom={0.72}>
            <WeatherHeader />
          </Tile>

          <Tile area="queue" label="Ferry queue" story="app-ferry-and-commute--queue" app zoom={0.84}>
            <View style={{ gap: 8, padding: 12 }}><QueueBadge preview="low" /><QueueBadge preview="full" /></View>
          </Tile>

          <Tile area="quiz" label="Quiz" story="app-home-and-news--quiz-entry" app zoom={0.72}>
            <View style={{ padding: 16 }}><QuizCard /></View>
          </Tile>

          <Tile area="news" label="News" story="app-home-and-news--news-cards" app zoom={0.82}>
            <View style={{ gap: 12, padding: 14 }}><NewsCard nyhet={news} /><NewsCard nyhet={newsList[1]} variant="compact" /></View>
          </Tile>

          <Hero />

          <Tile area="events" label="Calendar" story="app-events-booking-tickets-quiz--event-calendar" app zoom={0.78}>
            <View style={{ padding: 12 }}><Calendar /></View>
          </Tile>

          <Tile area="ferry" label="Departures" story="app-ferry-and-commute--departures" app zoom={0.72}>
            <State initial={"ferry" as any}>{(mode, set) => <View style={{ height: 640 }}><KommunikasjonSheet mode={mode} onModeChange={set} onOpenOverview={nothing} /></View>}</State>
          </Tile>

          <Tile area="ui" label="Controls" story="design-system-actions-button--variants">
            <div className="flex h-full flex-col gap-3 p-4">
              <State initial="week">{(v, set) => <Segmented label="Periode" value={v} onChange={set} options={[{ value: "day", label: "I dag" }, { value: "week", label: "Uka" }, { value: "all", label: "Alt" }]} />}</State>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm">Meld meg på</Button>
                <Button size="sm" variant="soft">Del</Button>
                <State initial>{(v, set) => <Chip selected={v} onClick={() => set(!v)}>Kultur</Chip>}</State>
                <State initial>{(v, set) => <Switch checked={v} onChange={set} label="Varsler" />}</State>
              </div>
            </div>
          </Tile>

          <Tile area="ticket" label="Ticket" story="app-events-booking-tickets-quiz--ticket-pass" app zoom={0.5}>
            <View style={{ height: 520, alignItems: "center", paddingTop: 20 }}><Pass t={ticket} w={340} n={1} i={0} onOpen={nothing} /></View>
          </Tile>
        </main>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export const Welcome: StoryObj = { render: () => <Board /> };
