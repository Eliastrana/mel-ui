import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Segmented } from "./Segmented";

const meta = { title: "Design system/Actions/Segmented", component: Segmented } satisfies Meta<typeof Segmented>;
export default meta;

export const Default: StoryObj = {
  render: function Render() {
    const [v, setV] = useState("list");
    return <Segmented label="Visning" value={v} onChange={setV} options={[{ value: "list", label: "Kommende" }, { value: "going", label: "Påmeldt", count: 3 }, { value: "cal", label: "Kalender" }]} />;
  },
};
