import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card } from "./Card";
import { Group, Row } from "./Group";
import { PageHeader, SectionHeader } from "./Headers";

const meta: Meta = { title: "Design system/Layout/Cards and rows" };
export default meta;
type Story = StoryObj;

export const Cards: Story = {
  render: () => (
    <Card className="max-w-sm">
      <h3 className="font-display text-2xl font-bold">Dugnad på havna</h3>
      <p className="mt-1 text-sm text-mel-muted">Lørdag kl. 11. Ta med hansker.</p>
      <Button className="mt-4">Meld deg på</Button>
    </Card>
  ),
};

export const Rows: Story = {
  render: () => (
    <div className="max-w-md">
      <Group title="Konto">
        <Row title="Profil" detail="Navn og bilde" icon="person" onClick={() => {}} />
        <Row title="Varsler" icon="notifications" href="#varsler" trailing={<Badge tone="grey">3 på</Badge>} />
        <Row title="Versjon" trailing={<span className="text-sm text-mel-muted">1.7.0</span>} />
      </Group>
    </div>
  ),
};

export const Headers: Story = {
  render: () => (
    <div className="space-y-8">
      <PageHeader title="Billetter" about="Salg og innsjekk for alle arrangementer." action={<Button icon="add">Ny billett</Button>} />
      <SectionHeader title="Siste nytt" action="Se alle" href="#nyheter" />
    </div>
  ),
};
