import type { Meta } from "@storybook/react-native-web-vite";
import AdminShell from "@web/components/admin/AdminShell";
import AdminLink from "@web/components/admin/AdminLink";
import AddPersonModal from "@web/components/admin/AddPersonModal";
import GrantEditor from "@web/components/admin/GrantEditor";
import PermissionsTable from "@web/components/admin/PermissionsTable";
import { EventFacts, Tickets } from "@web/components/admin/tickets";
import { Avatar, Badge, Button, ErrorNote, Group, Icon, LinkButton, PageHeader, SearchInput, Segmented, SkeletonList, Spinner, Stat, SwitchRow } from "@web/components/admin/ui";
import { adminEvent } from "../../mocks/data";
import { Opener, State, nothing, saved } from "../helpers";
import { grantEvents, person, tickets } from "../demo";

export default { title: "Website/Admin", parameters: { platform: "web" } } satisfies Meta;

export const Shell = { render: () => <AdminShell><PageHeader title="Billetter" about="Salg og innsjekk." /></AdminShell> };
export const EntryLink = { render: () => <AdminLink /> };
export const HeaderAndButtons = { render: () => <><PageHeader title="Brukere" about="Alle med konto." action={<Button icon="download">Last ned</Button>} /><div className="flex gap-3"><Button variant="soft" icon="refresh">Oppdater</Button><Button busy icon="refresh">Henter</Button><LinkButton href="/admin" icon="arrow_back">Tilbake</LinkButton></div></> };
export const BadgesStatsAvatars = { render: () => <div className="space-y-4"><div className="flex gap-2"><Badge>Betalt</Badge><Badge tone="solid">Brukt</Badge><Badge tone="grey">Utkast</Badge><Badge tone="red">Avlyst</Badge><Avatar name="Kari" /><Icon name="star" /><Spinner /></div><div className="grid max-w-md grid-cols-3 gap-3"><Stat label="I dag" value={42} /><Stat label="Uke" value={310} /><Stat label="Totalt" value={5877} /></div></div> };
export const Filters = { render: () => <State initial="all">{(v, set) => <State initial="">{(q, setQ) => <div className="space-y-3"><Segmented label="Vis" value={v} onChange={set} options={[{ value: "all", label: "Alle", count: 12 }, { value: "used", label: "Brukt", count: 3 }]} /><SearchInput value={q} onChange={setQ} placeholder="Søk" /></div>}</State>}</State> };
export const Settings = { render: () => <State initial>{(on, set) => <div className="max-w-md"><Group title="Tilganger"><SwitchRow label="Administrator" about="Kan godkjenne saker" checked={on} onChange={set} /></Group></div>}</State> };
export const Loading = { render: () => <SkeletonList rows={4} /> };
export const Failed = { render: () => <ErrorNote message="Ingen nettforbindelse" retry={nothing} /> };
export const EventSummary = { render: () => <EventFacts e={adminEvent as any} start={adminEvent.date} /> };
export const TicketList = { render: () => <Tickets tickets={tickets} /> };
export const Permissions = { render: () => <PermissionsTable people={[person, { ...person, uid: "me", name: "Kari Nordmann", superAdmin: true }]} onPick={nothing} /> };
export const EditAccess = { render: () => <Opener label="Endre tilgang">{(open, close) => <GrantEditor open={open} person={person} events={grantEvents} onSaved={saved as any} onClose={close} />}</Opener> };
export const AddPerson = { render: () => <Opener label="Legg til person">{(open, close) => <AddPersonModal open={open} onClose={close} onPick={close} />}</Opener> };
