import type { Meta, StoryObj } from "@storybook/react-vite";
import { space } from "../tokens/index.js";
import { Icon } from "../components/Icon";

const meta: Meta = { title: "Design system/Foundations/Shape and icons", tags: ["!autodocs"] };
export default meta;

export const Radius: StoryObj = {
  name: "Corners and shadows",
  render: () => (
    <div className="flex flex-wrap gap-5">
      {["rounded-lg", "rounded-xl", "rounded-2xl", "rounded-3xl", "rounded-full"].map((r) => (
        <div key={r} className={`grid h-28 w-28 place-items-center bg-mel-surface text-xs shadow-card ring-1 ring-mel-line ${r}`}>{r}</div>
      ))}
      {["shadow-card", "shadow-float"].map((s) => (
        <div key={s} className={`grid h-28 w-28 place-items-center rounded-3xl bg-mel-surface text-xs ${s}`}>{s}</div>
      ))}
    </div>
  ),
};

export const Spacing: StoryObj = {
  render: () => (
    <div className="space-y-3">
      {Object.entries(space).map(([name, px]) => (
        <div key={name} className="flex items-center gap-4 text-sm">
          <span className="w-10 font-semibold">{name}</span>
          <span className="h-4 rounded bg-mel-accent" style={{ width: px }} />
          <span className="text-mel-muted">{px} px</span>
        </div>
      ))}
    </div>
  ),
};

export const Icons: StoryObj = {
  render: () => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-3">
      {["directions_boat", "videocam", "calendar_month", "confirmation_number", "notifications", "redeem", "star", "search", "close", "chevron_right", "arrow_forward", "location_on", "person", "refresh", "check", "light_mode", "dark_mode", "inbox"].map((n) => (
        <div key={n} className="flex flex-col items-center gap-2 rounded-xl bg-mel-surface p-3 text-center text-xs">
          <Icon name={n} className="text-3xl text-mel-accent" />
          {n}
        </div>
      ))}
    </div>
  ),
};
