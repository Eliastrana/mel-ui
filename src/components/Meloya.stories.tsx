import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Departure } from "./Departure";
import { EventRow } from "./EventRow";
import { Group } from "./Group";
import { NewsCard } from "./NewsCard";
import { QueueBadge } from "./QueueBadge";
import { QuizAnswer, QuizBanner } from "./Quiz";
import { TicketCard } from "./TicketCard";

const meta: Meta = { title: "Design system/Meløya/Content" };
export default meta;
type Story = StoryObj;

/** A drawn stand-in for a photo, so the repository holds no pictures of real people or places. */
const photo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice"><rect width="160" height="100" fill="#CFE6F2"/><circle cx="120" cy="30" r="12" fill="#EBD9B4"/><path d="M0 70 40 28l26 34 22-20 40 38 32-24v44H0z" fill="#3F5551"/><path d="M0 72h160v28H0z" fill="#0E6B63"/></svg>')}`;

export const News: Story = {
  render: () => (
    <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
      <NewsCard title="Ny båtrute fra Ørnes til sommeren" href="#1" date="14. des" category="Samferdsel" excerpt="Ruten skal etter planen gå tre dager i uken gjennom hele sommeren." image={photo} author={{ name: "Kari Nordmann" }} />
      <div className="space-y-3">
        <NewsCard variant="compact" title="Julemarked i Glomfjord på lørdag" href="#2" date="12. des" category="Kultur" image={photo} />
        <NewsCard variant="compact" title="Stengt vei ved Reipå i helga" href="#3" date="11. des" />
      </div>
    </div>
  ),
};

export const Events: Story = {
  render: () => (
    <div className="max-w-md space-y-2">
      <EventRow title="Julekonsert i Meløy kirke" href="#1" day={18} month="des" time="19:00" place="Meløya" going />
      <EventRow title="Romjulsturnering" href="#2" day={28} month="des" time="12:00" place="Ørnes" />
    </div>
  ),
};

export const Queue: Story = {
  name: "Ferry queue",
  render: () => (
    <div className="max-w-md space-y-3">
      {(["none", "low", "some", "full"] as const).map((level) => (
        <QueueBadge key={level} level={level} time="14:05" onClick={() => {}} />
      ))}
      <QueueBadge onClick={() => {}} />
    </div>
  ),
};

export const Departures: Story = {
  render: () => (
    <div className="max-w-md">
      <Group title="Fra Ørnes i dag">
        <Departure time="14:30" from="Ørnes" to="Meløya" inMinutes={25} />
        <Departure time="16:10" from="Ørnes" to="Bolga" note="Signalanløp" />
        <Departure time="18:00" from="Ørnes" to="Meløya" cancelled />
      </Group>
    </div>
  ),
};

export const Tickets: Story = {
  render: () => (
    <div className="grid max-w-3xl items-start gap-4 sm:grid-cols-2">
      <TicketCard onBuy={() => {}} />
      <TicketCard owned="2 personer · 2 × Voksen" onBuy={() => {}} onShow={() => {}} />
    </div>
  ),
};

export const Quiz: Story = {
  render: function Render() {
    const [picked, setPicked] = useState<number | null>(null);
    const answers = ["Ørnes", "Glomfjord", "Reipå"];
    return (
      <div className="max-w-md space-y-4">
        <QuizBanner title="Julequiz: 10 dager med quiz!" detail="Fra 15. til 24. desember" href="#quiz" />
        <div className="space-y-3 rounded-3xl bg-gradient-to-b from-[#06201F] via-[#0E4540] to-[#146A5C] p-6 text-white">
          <h2 className="font-display text-3xl font-bold leading-tight">Hva er kommunesenteret i Meløy?</h2>
          {answers.map((a, i) => (
            <QuizAnswer key={a} letter={"ABC"[i]} onClick={() => setPicked(i)} state={picked === null ? "idle" : i === 0 ? "right" : i === picked ? "wrong" : "dimmed"}>
              {a}
            </QuizAnswer>
          ))}
          {picked !== null ? <button type="button" onClick={() => setPicked(null)} className="text-sm font-bold underline">Prøv igjen</button> : null}
        </div>
      </div>
    );
  },
};
