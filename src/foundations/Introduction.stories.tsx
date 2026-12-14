import type { Meta, StoryObj } from "@storybook/react-vite";

const meta: Meta = { title: "Introduction", tags: ["!autodocs"] };
export default meta;

export const Welcome: StoryObj = {
  render: () => (
    <div className="max-w-2xl space-y-4">
      <h1 className="font-display text-6xl font-bold">mel-UI</h1>
      <p className="text-lg">The design system of the Meløya app and meloya.no: sea green, warm stone and Redaction for headings.</p>
      <ul className="list-disc space-y-1 pl-5 text-mel-muted">
        <li>Switch light and dark with the Theme button in the toolbar.</li>
        <li>Capsules for anything you press, large rounded cards for anything you read.</li>
        <li>Components use the semantic colours (mel-*), never raw hex, so dark mode comes for free.</li>
        <li>Sentence case everywhere; no all caps.</li>
      </ul>
    </div>
  ),
};
