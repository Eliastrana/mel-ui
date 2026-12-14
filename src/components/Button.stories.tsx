import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "./Button";
import { Chip } from "./Chip";
import { IconButton } from "./IconButton";

const meta = {
  title: "Design system/Actions/Button",
  component: Button,
  args: { children: "Kjøp billetter", variant: "primary", size: "md" },
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "soft", "plain", "danger"] },
    size: { control: "inline-radio", options: ["sm", "md", "lg"] },
    icon: { control: "text" },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="space-y-4">
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} className="flex flex-wrap items-center gap-3">
          <Button size={size}>Lagre</Button>
          <Button size={size} variant="soft" icon="videocam">Se live</Button>
          <Button size={size} variant="plain">Avbryt</Button>
          <Button size={size} variant="danger" icon="delete">Slett</Button>
        </div>
      ))}
    </div>
  ),
};

export const States: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3">
      <Button busy>Lagrer</Button>
      <Button disabled>Utsolgt</Button>
      <Button block size="lg">Full bredde</Button>
      <Button href="https://www.meloya.no" variant="soft" icon="open_in_new">Lenke til meloya.no</Button>
    </div>
  ),
};

export const IconButtons: Story = {
  render: () => (
    <div className="flex gap-3">
      <IconButton icon="search" label="Søk" />
      <IconButton icon="share" label="Del" look="soft" />
      <IconButton icon="close" label="Lukk" look="glass" />
    </div>
  ),
};

export const Chips: Story = {
  render: function Render() {
    const [on, setOn] = useState("Alle");
    return (
      <div className="flex flex-wrap gap-2">
        {["Alle", "Kultur", "Idrett", "Næring", "Friluftsliv"].map((c) => (
          <Chip key={c} selected={on === c} onClick={() => setOn(c)}>{c}</Chip>
        ))}
      </div>
    );
  },
};
