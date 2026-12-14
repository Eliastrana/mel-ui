import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "./Button";
import { Select, TextArea, TextField } from "./Field";
import { Group, SwitchRow } from "./Group";
import { SearchInput } from "./SearchInput";
import { Switch } from "./Switch";

const meta: Meta = { title: "Design system/Forms/Inputs" };
export default meta;
type Story = StoryObj;

export const Fields: Story = {
  render: () => (
    <form className="max-w-sm space-y-4" onSubmit={(e) => e.preventDefault()}>
      <TextField label="Navn" placeholder="Ola Nordmann" required />
      <TextField label="E-post" type="email" defaultValue="ola@" error="Skriv en gyldig e-postadresse" />
      <Select label="Kategori" placeholder="Velg kategori" defaultValue="" options={[{ value: "kultur", label: "Kultur" }, { value: "idrett", label: "Idrett" }]} />
      <TextArea label="Beskrivelse" help="Vises på arrangementssiden" />
      <TextField label="Sperret felt" disabled defaultValue="Kan ikke endres" />
      <Button type="submit" size="lg" block>Send inn</Button>
    </form>
  ),
};

export const Search: Story = {
  render: function Render() {
    const [q, setQ] = useState("");
    return <SearchInput value={q} onChange={setQ} placeholder="Søk i arrangementer" className="max-w-sm" />;
  },
};

export const Switches: Story = {
  render: function Render() {
    const [a, setA] = useState(true);
    const [b, setB] = useState(false);
    return (
      <div className="max-w-md space-y-6">
        <div className="flex gap-4">
          <Switch label="På" checked={a} onChange={setA} />
          <Switch label="Lagrer" checked busy onChange={() => {}} />
          <Switch label="Av og sperret" checked={false} disabled onChange={() => {}} />
        </div>
        <Group title="Julequiz" footer="Du får ikke varsel om du allerede har spilt.">
          <SwitchRow title="Dagens quiz" detail="En påminnelse hver dag fra 15. til 24. desember" icon="redeem" checked={a} onChange={setA} />
          <SwitchRow title="Nye arrangementer" icon="calendar_month" checked={b} onChange={setB} />
        </Group>
      </div>
    );
  },
};
