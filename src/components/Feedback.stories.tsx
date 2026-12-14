import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "./Button";
import { EmptyState, ErrorNote, Skeleton, SkeletonList } from "./Feedback";
import { TextField } from "./Field";
import { ConfirmDialog, Modal } from "./Modal";
import { Spinner } from "./Spinner";

const meta: Meta = { title: "Design system/Feedback/States and dialogs" };
export default meta;
type Story = StoryObj;

export const Loading: Story = {
  render: () => (
    <div className="max-w-xl space-y-4">
      <div className="flex items-center gap-3 text-mel-accent"><Spinner /><Spinner className="h-8 w-8" /></div>
      <Skeleton className="h-4 w-64" />
      <SkeletonList rows={3} />
    </div>
  ),
};

export const Problems: Story = {
  render: () => (
    <div className="max-w-xl space-y-4">
      <ErrorNote message="Ingen nettforbindelse" retry={() => {}} />
      <EmptyState icon="calendar_month" title="Ingen arrangementer" about="Det er ikke lagt inn noe ennå." action={<Button icon="add">Legg til</Button>} />
    </div>
  ),
};

export const Dialog: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Åpne dialog</Button>
        <Modal open={open} onClose={() => setOpen(false)} title="Nytt arrangement" footer={<><Button variant="soft" onClick={() => setOpen(false)}>Avbryt</Button><Button onClick={() => setOpen(false)}>Lagre</Button></>}>
          <TextField label="Tittel" />
        </Modal>
      </>
    );
  },
};

export const Confirm: Story = {
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="danger" onClick={() => setOpen(true)}>Slett innlegg</Button>
        <ConfirmDialog open={open} onClose={() => setOpen(false)} onConfirm={() => setOpen(false)} />
      </>
    );
  },
};
