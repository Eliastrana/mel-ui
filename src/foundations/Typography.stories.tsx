import type { Meta, StoryObj } from "@storybook/react-vite";

const meta: Meta = { title: "Design system/Foundations/Typography", tags: ["!autodocs"] };
export default meta;

const rows = [
  ["Page title", "font-display text-5xl font-bold tracking-tight", "Meløya på en onsdag"],
  ["Section", "font-display text-2xl font-bold tracking-tight", "Arrangementer"],
  ["Card title", "text-xl font-bold tracking-tight", "Ny båtrute fra Ørnes"],
  ["Row", "text-base", "Varsler om nye arrangementer"],
  ["Body", "text-sm", "Ferga går som vanlig i romjulen."],
  ["Detail", "text-xs text-mel-muted", "Oppdatert kl. 14:05"],
  ["Italic", "font-display italic text-2xl", "Midnattssol over Svartisen"],
];

export const Scale: StoryObj = {
  render: () => (
    <div className="space-y-6">
      {rows.map(([name, cls, sample]) => (
        <div key={name} className="grid items-baseline gap-2 sm:grid-cols-[10rem_1fr]">
          <div>
            <div className="text-sm font-semibold">{name}</div>
            <code className="text-xs text-mel-muted">{cls}</code>
          </div>
          <div className={cls}>{sample}</div>
        </div>
      ))}
    </div>
  ),
};
