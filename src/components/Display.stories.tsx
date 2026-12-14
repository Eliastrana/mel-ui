import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar, UserPill } from "./Avatar";
import { Badge, Tag } from "./Badge";
import { DataTable } from "./DataTable";
import { Stat } from "./Stat";

const meta: Meta = { title: "Design system/Display/Data" };
export default meta;
type Story = StoryObj;

export const BadgesAndTags: Story = {
  name: "Badges and tags",
  render: () => (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Badge>Betalt</Badge><Badge tone="solid">Påmeldt</Badge><Badge tone="grey">Utkast</Badge><Badge tone="amber">Venter</Badge><Badge tone="red">Innstilt</Badge>
      </div>
      <Tag>Kultur</Tag>
      <div className="rounded-3xl bg-gradient-to-br from-sea-900 to-sea-500 p-5"><Tag onPhoto>På bilde</Tag></div>
    </div>
  ),
};

export const Avatars: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar name="Kari" size="sm" /><Avatar name="Ola" /><Avatar name="Nina" size="lg" />
      <UserPill name="Kari Nordmann" />
    </div>
  ),
};

export const Stats: Story = {
  render: () => (
    <div className="grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
      <Stat label="I dag" value={42} /><Stat label="Siste 7 dager" value={310} /><Stat label="Siste 30 dager" value="1 204" /><Stat label="Totalt" value="5 877" />
    </div>
  ),
};

export const Table: Story = {
  render: () => (
    <DataTable
      caption="Bruk per dag"
      rowKey={(r) => r.day}
      rows={[{ day: "14. des", ferry: 182, live: 77 }, { day: "13. des", ferry: 141, live: 52 }, { day: "12. des", ferry: 203, live: 96 }]}
      columns={[{ key: "day", header: "Dag", cell: (r) => r.day }, { key: "ferry", header: "Ferge", cell: (r) => r.ferry, align: "right" }, { key: "live", header: "Se live", cell: (r) => r.live, align: "right" }]}
    />
  ),
};
