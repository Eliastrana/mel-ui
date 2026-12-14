import type { Meta, StoryObj } from "@storybook/react-vite";
import { palettes, sea, semantic, stone } from "../tokens/index.js";

const meta: Meta = { title: "Design system/Foundations/Colors", tags: ["!autodocs"] };
export default meta;

const Swatch = ({ color, name, note }: { color: string; name: string; note?: string }) => (
  <div>
    <div className="h-16 rounded-xl ring-1 ring-mel-line" style={{ background: color }} />
    <div className="mt-1.5 text-sm font-semibold">{name}</div>
    <div className="text-xs text-mel-muted">{note}</div>
  </div>
);
const grid = "grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3";
const Title = ({ children }: { children: string }) => <h2 className="mb-3 mt-8 font-display text-2xl font-bold first:mt-0">{children}</h2>;

export const Semantic: StoryObj = {
  render: (_, { globals }) => {
    const mode = globals.theme === "dark" ? "dark" : "light";
    return (
      <div className={grid}>
        {Object.entries(semantic).map(([name, v]) => (
          <Swatch key={name} color={`rgb(var(--mel-${name}))`} name={`mel-${name}`} note={`${v[mode]} · ${v.use}`} />
        ))}
      </div>
    );
  },
};

export const Scales: StoryObj = {
  render: () => (
    <div>
      {Object.entries({ sea, stone }).map(([name, scale]) => (
        <div key={name}>
          <Title>{name}</Title>
          <div className={grid}>
            {Object.entries(scale).map(([step, hex]) => (
              <Swatch key={step} color={hex} name={`${name}-${step}`} note={hex} />
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
};

export const AppPalettes: StoryObj = {
  name: "App palettes",
  render: () => (
    <div className="grid gap-4 sm:grid-cols-2">
      {Object.entries(palettes).map(([name, p]) => (
        <div key={name} className="rounded-3xl p-5 ring-1 ring-mel-line" style={{ background: p.background, color: p.ink }}>
          <div className="font-display text-3xl font-bold capitalize">{name}</div>
          <div className="text-sm">{p.about}</div>
          <div className="mt-4 flex gap-2 text-sm font-semibold">
            <span className="rounded-full px-4 py-2 text-white" style={{ background: p.accent }}>Primary</span>
            <span className="rounded-full px-4 py-2" style={{ background: p.accentSoft, color: p.accent }}>Soft</span>
          </div>
        </div>
      ))}
    </div>
  ),
};
