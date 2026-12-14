import type { Meta } from "@storybook/react-native-web-vite";
import React from "react";
import { Text, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import CommutePrompt from "@app/components/ferga/CommutePrompt";
import DeviationButton from "@app/components/ferga/DeviationButton";
import FerryLiveActivitySetting from "@app/components/ferga/FerryLiveActivitySetting";
import FerryOverview from "@app/components/ferga/FerryOverview";
import KommunikasjonSheet from "@app/components/ferga/KommunikasjonSheet";
import ModePager from "@app/components/ferga/ModePager";
import OsMap from "@app/components/ferga/OsMap";
import QueueBadge from "@app/components/ferga/QueueBadge";
import { VesselDetails } from "@app/components/ferga/VesselDetails";
import AlertScope from "@app/components/commute/AlertScope";
import CommuteCard from "@app/components/commute/CommuteCard";
import CommuteDirection from "@app/components/commute/CommuteDirection";
import { State, nothing } from "../helpers";

export default { title: "App/Ferry and commute", parameters: { platform: "app" } } satisfies Meta;

const Sheet = ({ children }: { children: (index: any) => React.ReactNode }) => {
  const index = useSharedValue(0);
  return <View style={{ minHeight: 140 }}>{children(index)}</View>;
};

export const Queue = { render: () => <>{(["none", "low", "some", "full"] as const).map((l) => <QueueBadge key={l} preview={l} />)}</> };
export const Departures = { render: () => <State initial={"ferry" as any}>{(mode, set) => <View style={{ height: 640 }}><KommunikasjonSheet mode={mode} onModeChange={set} onOpenOverview={nothing} /></View>}</State> };
export const Overview = { render: () => <State initial={"ferry" as any}>{(mode, set) => <FerryOverview mode={mode} onModeChange={set} />}</State> };
export const ModeSwipe = { render: () => <State initial={"ferry" as any}>{(mode, set) => <View style={{ height: 200 }}><ModePager mode={mode} onModeChange={set} renderPage={(m) => <Text style={{ padding: 24 }}>Side: {m}</Text>} /></View>}</State> };
export const Deviations = { render: () => <Sheet>{(i) => <DeviationButton sheetIndex={i} preview={[{ id: 1, title: "Forsinkelser i kveld", text: "Opptil 20 minutter.", created: new Date().toISOString(), updated: new Date().toISOString(), until: new Date(Date.now() + 86400000).toISOString() }]} />}</Sheet> };
export const AskToCommute = { render: () => <Sheet>{(i) => <CommutePrompt sheetIndex={i} preview />}</Sheet> };
export const LiveActivity = { render: () => <FerryLiveActivitySetting /> };
export const Map = { render: () => <View style={{ height: 320 }}><OsMap variant="card" /></View> };
export const Vessel = { render: () => <><VesselDetails isFerry vessel={{ mmsi: 1, name: "Meløyfjord", speed: 11.2, course: 220, latitude: 66.86, longitude: 13.7, msgtime: new Date().toISOString() } as any} /></> };
export const CommuteOnHome = { render: () => <CommuteCard /> };
export const Direction = { render: () => <CommuteDirection id="ornes-meloya" size={16} color="#0F2F2D" /> };
export const Scope = { render: () => <State initial>{(v, set) => <AlertScope onlyMine={v} onChange={set} />}</State> };
