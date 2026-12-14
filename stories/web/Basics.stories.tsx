import type { Meta } from "@storybook/react-native-web-vite";
import Button from "@web/design-system/ui/Button";
import NewsCardUI from "@web/design-system/news/NewsCardUI";
import Tag from "@web/components/ui/Tag";
import AnimatedModal, { ModalCloseButton } from "@web/components/ui/AnimatedModal";
import ConfirmActionModal from "@web/components/ui/ConfirmActionModal";
import DateField from "@web/components/ui/DateField";
import ContentTypeIndicator from "@web/components/ui/ContentTypeIndicator";
import ZoomableImage from "@web/components/util/ZoomableImage";
import { Opener, State, nothing } from "../helpers";
import { photo } from "../demo";

export default { title: "Website/Basics", parameters: { platform: "web" } } satisfies Meta;

export const Buttons = { render: () => <div className="flex flex-wrap gap-3"><Button>Primær</Button><Button variant="secondary">Sekundær</Button><Button variant="tertiary">Tertiær</Button><Button size="sm">Liten</Button><Button size="lg">Stor</Button><Button disabled>Sperret</Button></div> };
export const NewsCardBase = { render: () => <div className="max-w-sm"><NewsCardUI title="Ny båtrute fra Ørnes" dateLabel="14. desember" category="Samferdsel" excerpt="Ruten skal gå tre dager i uken." imageUrl={photo(0)} authorName="Kari Nordmann" authorImageUrl={photo(2)} /></div> };
export const Tags = { render: () => <Tag>Kultur</Tag> };
export const Modal = { render: () => <Opener>{(open, close) => <AnimatedModal isOpen={open} onClose={close} title="Tittel" description="En kort forklaring."><p>Innholdet i vinduet.</p></AnimatedModal>}</Opener> };
export const CloseButton = { render: () => <ModalCloseButton onClick={nothing} /> };
export const Confirm = { render: () => <Opener label="Slett">{(open, close) => <ConfirmActionModal isOpen={open} onClose={close} onConfirm={close} />}</Opener> };
export const Decade = { render: () => <State initial="">{(v, set) => <div className="max-w-xs"><DateField value={v} onChange={set} /></div>}</State> };
export const ContentType = { render: () => <ContentTypeIndicator word="Nyhet" color="#0E6B63" /> };
export const Zoom = { render: () => <div className="max-w-sm"><ZoomableImage {...({ src: photo(1), alt: "Tegnet landskap", width: 800, height: 500 } as any)} /></div> };
