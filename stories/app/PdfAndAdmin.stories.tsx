import type { Meta } from "@storybook/react-native-web-vite";
import React from "react";
import { View } from "react-native";
import DesignSheet from "@app/components/pdf-builder/DesignSheet";
import EditorScreen from "@app/components/pdf-builder/EditorScreen";
import SetupScreen from "@app/components/pdf-builder/SetupScreen";
import Toolbar from "@app/components/pdf-builder/Toolbar";
import Unsupported from "@app/components/pdf-builder/Unsupported";
import { ColorPicker, PicturePicker } from "@app/components/pdf-builder/pickers";
import PhotoCropper from "@app/components/ui/PhotoCropper";
import { Opener, State, nothing } from "../helpers";
import { photo } from "../demo";

export default { title: "App/Poster builder and photos", parameters: { platform: "app" } } satisfies Meta;

const appearance = { background: null, backgroundColor: "cream", imagePlacement: "top", imageSize: "medium" } as any;
export const Setup = { render: () => <View style={{ height: 720 }}><SetupScreen /></View> };
export const Editor = { render: () => <View style={{ height: 720 }}><EditorScreen /></View> };
export const EditorToolbar = { render: () => <Toolbar editing field="body" format={{ block: "p", active: [], size: null }} textScale={1} atLimit={false} wholePage={false} onCommand={nothing} onTextScale={nothing} onWholePage={nothing} onDesign={nothing} /> };
export const Design = { render: () => <Opener label="Utseende">{(open, close) => <DesignSheet visible={open} onClose={close} appearance={appearance} onAppearance={nothing} presets={[]} customTemplates={[]} onApplyTemplate={nothing} onSaveTemplate={nothing} onDeleteTemplate={nothing} />}</Opener> };
export const Colors = { render: () => <State initial="cream">{(v, set) => <ColorPicker value={v} onChange={set} />}</State> };
export const Pictures = { render: () => <PicturePicker presets={[{ url: photo(0), label: "Hav" }, { url: photo(1), label: "Fjell" }] as any} value={null} placement="top" size="medium" onSelect={nothing} onPickOwn={nothing} onPlacement={nothing} onSize={nothing} /> };
export const NeedsNewerApp = { render: () => <Unsupported /> };
export const Crop = { render: () => <Opener label="Beskjær bilde">{(open, close) => <PhotoCropper source={open ? { uri: photo(2), width: 800, height: 500 } : null} onCancel={close} onDone={close} />}</Opener> };
