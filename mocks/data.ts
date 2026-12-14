/** Made-up data. Every person, listing and event here is fictional. Dates are relative to today. */
import { photo } from "./art";
import { transportRoutes } from "../sources/app/lib/transport";

const DAY = 86_400_000;
export const iso = (days = 0, hour = 18, minute = 0) => {
  const d = new Date(Date.now() + days * DAY);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};
export const ymd = (days = 0) => iso(days, 12).slice(0, 10);
export const at = (days = 0) => new Date(iso(days));

export const ME = { uid: "me", name: "Kari Nordmann", email: "kari@example.no" };
export const PEOPLE = [ME, { uid: "u2", name: "Ola Hansen", email: "ola@example.no" }, { uid: "u3", name: "Nina Berg", email: "nina@example.no" }, { uid: "u4", name: "Per Olsen", email: "per@example.no" }];
const who = (i: number) => PEOPLE[i % PEOPLE.length];

const block = (text: string, style = "normal") => ({ _type: "block", _key: text.slice(0, 8) + style, style, markDefs: [], children: [{ _type: "span", _key: "s", text, marks: [] }] });
export const BODY = [
  block("Ferga går som vanlig gjennom hele romjulen, og det blir ekstra avganger lille julaften."),
  block("Slik kommer du deg dit", "h2"),
  block("Ta båten fra Ørnes. Turen tar omtrent tjue minutter, og det er gangavstand fra kaia."),
  block("Husk refleks når du går langs veien.", "blockquote"),
];
const asset = (i: number) => ({ _id: `img-${i}`, _type: "sanity.imageAsset", url: photo(i), metadata: { dimensions: { width: 800, height: 500, aspectRatio: 1.6 } } });
const image = (i: number) => ({ _type: "image", asset: { _ref: `img-${i}`, _type: "reference" }, url: photo(i) });
const ref = (id: string) => ({ _ref: id, _type: "reference" });
const slug = (current: string) => ({ _type: "slug", current });

const categories = ["Kultur", "Samferdsel", "Idrett", "Næring"].map((title, i) => ({ _id: `kat-${i}`, _type: "kategori", title, slug: slug(title.toLowerCase()) }));
const titles = ["Ny båtrute fra Ørnes til sommeren", "Julemarked i Glomfjord på lørdag", "Dugnad på havna ga ny flytebrygge", "Rekordsesong for turlaget", "Skolekorpset spiller i kirka", "Veien ved Reipå åpner igjen"];
const events = [["Julekonsert i Meløy kirke", "Meløya", 2, 19], ["Romjulsturnering", "Ørnes", 9, 12], ["Quizkveld på grendehuset", "Meløysund", 4, 20], ["Turmarsj til Skolten", "Bolga", 12, 11]] as const;

export const sanityDocs: any[] = [
  ...Array.from({ length: 6 }, (_, i) => asset(i)),
  ...categories,
  { _id: "j1", _type: "journalist", name: "Kari Nordmann", slug: slug("kari"), bio: "Skriver om livet på øyene.", image: image(2), email: "kari@example.no" },
  ...titles.map((title, i) => ({ _id: `n${i}`, _type: "nyhet", title, slug: slug(`sak-${i}`), publishedAt: iso(-i - 1), excerpt: "Slik blir det de neste ukene, og dette betyr det for deg som bor her.", mainImage: image(i), kategori: ref(`kat-${i % 4}`), journalist: ref("j1"), body: BODY })),
  ...events.map(([title, location, days, hour], i) => ({ _id: `a${i}`, _type: "aktiviteter", title, location, date: iso(days, hour), endTime: iso(days, hour + 2), description: "Alle er velkomne. Det blir enkel servering.", image: image(i + 1), isRecurring: i === 2, recurrence: i === 2 ? { frequency: "WEEKLY", interval: 1, count: 8 } : undefined, requiresTicket: i === 0, ticketPrice: 150, price: 150, capacity: 120 })),
  ...["Skolten", "Meløy kirke", "Bolga havn", "Reipå strand", "Ørnes brygge"].map((title, i) => ({ _id: `l${i}`, _type: "location", title, name: title, slug: slug(`sted-${i}`), description: "Et fint sted å stoppe, med utsikt mot Svartisen.", address: "Havneveien 1, 8150 Ørnes", phone: "00 00 00 00", email: "post@example.no", link: "https://example.no", latitude: 66.86 + i * 0.01, longitude: 13.7 + i * 0.02, image: image(i), mainImage: image(i), kategori: ref(`kat-${i % 4}`), body: BODY })),
  ...["Lege og helse", "Renovasjon", "Skole og barnehage"].map((title, i) => ({ _id: `li${i}`, _type: "lokalinfo", title, slug: slug(`info-${i}`), description: "Åpningstider, kontakt og praktisk informasjon.", image: image(i + 2), body: BODY, content: BODY, phone: "00 00 00 00", order: i })),
  { _id: "hloc", _type: "highlightedLocations", title: "Utvalgte steder", locations: [ref("l0"), ref("l1"), ref("l2")] },
  { _id: "v1", _type: "video", title: "Sommer på Meløya", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", publishedAt: iso(-20) },
  ...["Morgen ved kaia", "Skolten i sola"].map((title, i) => ({ _id: `fp${i}`, _type: "frontpageImage", title, alt: title, order: i, image: image(i), imageUrl: photo(i), photographer: "Tegning", publishedAt: iso(-i) })),
  { _id: "a-today", _type: "aktiviteter", title: "Kaffe på grendehuset", isRecurring: false, location: "Meløysund", date: iso(0, 23, 30), description: "Kom innom.", image: image(2) },
  { _id: "hl", _type: "highlightedLokalinfo", title: "Nyttig å vite", displayComponent: "grid", lokalinfoEntries: [0, 1, 2].map((i) => ({ _type: "reference", _ref: `li${i}` })) },
  { _id: "q1", _type: "dailyQuiz", date: ymd(0), title: "Dagens quiz", questions: [{ _key: "a", question: "Hva er kommunesenteret i Meløy?", options: ["Ørnes", "Glomfjord", "Reipå"], answers: ["Ørnes", "Glomfjord", "Reipå"], correctIndex: 0, correct: 0, explanation: "Ørnes er kommunesenteret." }] },
  { _id: "bi", _type: "bookingInfo", fjellheimPriser: [{ _key: "1", label: "Døgn", price: 1500 }], fjellheimNote: "Ta med eget sengetøy.", urdPriser: [{ _key: "1", label: "Døgn", price: 900 }], samfunnssalenPriser: [{ _key: "1", label: "Kveld", price: 2000 }] },
  { _id: "dp", _type: "datePage", title: "Julen 2026", description: "Alt som skjer i jula.", startDate: ymd(-3), endDate: ymd(20), image: image(1) },
  { _id: "hist", _type: "historiskLokasjon", title: "Gamlehandelen", name: "Gamlehandelen", description: "Her lå landhandelen fra 1890 til 1962.", latitude: 66.87, longitude: 13.72, image: image(3) },
];

const rows = (n: number, make: (i: number) => Record<string, unknown>, prefix: string) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${prefix}${i}`, make(i)]));
const owner = (i: number) => ({ ownerId: who(i).uid, ownerName: who(i).name, ownerPhotoUrl: null });
const author = (i: number) => ({ userId: who(i).uid, uid: who(i).uid, displayName: who(i).name, photoURL: null });

/** Firestore, keyed by collection path. A trailing collection name also matches sub-collections (events/x/comments). */
export const firestore: Record<string, Record<string, any>> = {
  carpoolTrips: rows(3, (i) => ({ from: ["Meløysund", "Ørnes", "Skagen"][i], to: ["Bodø", "Glomfjord", "Ørnes"][i], date: ymd(i + 1), time: "08:00", arrivalTime: "09:30", seats: 3, note: "Plass til litt bagasje.", coverImageUrl: photo(i), ...owner(i), createdAt: at(-1), expiresAt: at(i + 2), joinedUserIds: i ? [] : ["u2"] }), "trip"),
  carpoolNeeds: rows(2, (i) => ({ from: ["Meløygården", "Bodø"][i], to: ["Ørnes", "Skagen"][i], date: ymd(i + 2), time: "15:30", seatsNeeded: 1 + i, note: "Kan bidra med bensin.", phoneNumber: "00 00 00 00", ...owner(i + 1), createdAt: at(-1), expiresAt: at(i + 3) }), "need"),
  annonser: rows(4, (i) => ({ tittel: ["Sofa gis bort", "Robåt selges", "Ønsker å kjøpe ved", "Tilbyr snømåking"][i], beskrivelse: "Pent brukt. Hentes etter avtale.", pris: [null, 12000, null, 200][i], type: ["GI_BORT", "SELGE", "ONSKES_KJOPT", "TILBYR_HJELP"][i], kategori: ["MOBLER", "SPORT", "ANNET", "ASSISTANSE"][i], bildeUrl: photo(i), eierId: who(i).uid, eierNavn: who(i).name, telefon: "00 00 00 00", opprettet: at(-i) }), "ad"),
  historie: rows(3, (i) => ({ tittel: ["Dampskipskaia", "Skolekretsen i 1952", "Den store snøvinteren"][i], beskrivelse: "Fortalt av de eldste i bygda, skrevet ned så det ikke blir glemt.", dato: ["1931-01-01", "1952-01-01", "1968-01-01"][i], kategori: ["MELOYSUND", "VIKA", "FJELLET"][i], bildeUrls: [photo(i + 1)], eierId: who(i).uid, eierNavn: who(i).name, opprettet: at(-i) }), "h"),
  comments: rows(3, (i) => ({ text: ["Dette gleder vi oss til!", "Kommer med hele familien.", "Er det parkering ved kirka?"][i], ...author(i), createdAt: at(-i), eventTitle: "Julekonsert" }), "c"),
  rsvps: rows(3, (i) => ({ ...author(i), occurrenceId: "a0", eventId: "a0", title: "Julekonsert i Meløy kirke", date: iso(2, 19), createdAt: at(-1) }), "r"),
  reactions: rows(3, (i) => ({ emoji: ["/reactions/like.png", "/reactions/hjerte.png", "/reactions/latter.png"][i], users: PEOPLE.slice(0, 3 - i).map((p) => p.uid) }), "x"),
  polls: { p0: { question: "Hvilken dag passer dugnaden?", options: [{ id: "a", label: "Lørdag", votes: 12 }, { id: "b", label: "Søndag", votes: 5 }] } },
  publicUsers: Object.fromEntries(PEOPLE.map((p, i) => [p.uid, { displayName: p.name, photoURL: null, meloyverseLat: 66.86 + i * 0.008, meloyverseLng: 13.7 + i * 0.012 }])),
  users: { me: { displayName: ME.name, alertPrefs: { news: true, events: true, quiz: true }, birthday: ymd(0) } },
  birthdays: rows(2, (i) => ({ uid: who(i + 1).uid, name: who(i + 1).name, displayName: who(i + 1).name, birthday: `1980-${ymd(i * 3).slice(5)}`, date: ymd(i * 3), monthDay: ymd(i * 3).slice(5), photoURL: null }), "b"),
  julehilsener: rows(3, (i) => ({ ...author(i), imageUrl: photo(i), text: ["God jul til alle på øya!", "Riktig god høytid.", "Vi ses i romjula."][i], emoji: ["🎄", "⭐", "🕯️"][i], createdAt: at(-i) }), "j"),
  quizResults: rows(4, (i) => ({ userId: who(i).uid, date: ymd(0), totalQuestions: 10, correctCount: 9 - i, createdAt: at(0) }), "qr"),
  snowmanScores: rows(3, (i) => ({ uid: who(i).uid, displayName: who(i).name, name: who(i).name, score: 840 - i * 120 }), "s"),
  meloyverseHouses: rows(3, (i) => ({ uid: who(i).uid, displayName: who(i).name, lat: 66.86 + i * 0.006, lng: 13.71 + i * 0.01 }), "m"),
  bookingRequests: rows(2, (i) => ({ hytte: ["fjellheim", "urd"][i], name: who(i + 1).name, userId: who(i + 1).uid, from: ymd(8 + i * 7), to: ymd(10 + i * 7), status: i ? "approved" : "pending", people: 4, message: "Familietreff.", createdAt: at(-1) }), "bk"),
  meloydaganEvents: rows(4, (i) => ({ title: ["Åpning på kaia", "Barnas dag", "Allsang", "Fyrverkeri"][i], description: "Del av Meløydagan.", date: ymd(10 + Math.floor(i / 2)), startTime: `${12 + i * 2}:00`, endTime: `${13 + i * 2}:00`, locationId: `loc${i % 2}`, locationName: ["Kaia", "Skoleplassen"][i % 2] }), "md"),
  meloydaganLocations: rows(2, (i) => ({ name: ["Kaia", "Skoleplassen"][i], title: ["Kaia", "Skoleplassen"][i], lat: 66.862 + i * 0.002, lng: 13.71 + i * 0.003 }), "loc"),
  meloydaganNews: rows(2, (i) => ({ title: ["Programmet er klart", "Vi trenger frivillige"][i], body: "Meld deg til komiteen.", excerpt: "Meld deg til komiteen.", imageUrl: photo(i), publishedAt: iso(-i), createdAt: at(-i) }), "mn"),
  paskelabyrintResults: rows(3, (i) => ({ userId: who(i).uid, displayName: who(i).name, timeMs: 61000 + i * 9000, moves: 40 + i * 6, createdAt: at(-i) }), "pr"),
  stedsnavn: rows(3, (i) => ({ name: ["Skolten", "Vika", "Verret"][i], description: "Gammelt stedsnavn.", lat: 66.86 + i * 0.01, lng: 13.71 }), "st"),
};

const departures = (from: number) => Array.from({ length: 5 }, (_, i) => ({ id: `d${from}${i}`, aimedDepartureTime: new Date(Date.now() + (25 + i * 80 + from * 7) * 60000).toISOString(), expectedDepartureTime: new Date(Date.now() + (25 + i * 80 + from * 7) * 60000).toISOString(), realtime: i === 0, cancelled: i === 3, requestStop: false, line: "18-187", notices: [] }));

const tickets = PEOPLE.map((p, i) => ({ id: `t${i}`, holder: p.name, email: p.email, items: [{ type: "Voksen", qty: 1 + (i % 2), price: 150 }], count: 1 + (i % 2), price: 150 * (1 + (i % 2)), status: i === 1 ? "used" : "valid", boughtAt: iso(-3), usedAt: i === 1 ? iso(0) : null, scannedBy: i === 1 ? ME.name : null }));
export const adminEvent = { id: "a0", title: "Julekonsert i Meløy kirke", date: iso(2, 19), location: "Meløya", capacity: 120, types: [{ name: "Voksen", price: 150 }, { name: "Barn", price: 50 }], gone: false, scanners: ["me"], people: 6, entered: 2, revenue: 900, occurrences: [{ occurrenceId: "a0", date: ymd(2), startsAt: iso(2, 19), tickets, people: 6, entered: 2, revenue: 900 }] };

export const callables: Record<string, (input: any) => unknown> = {
  adminAccess: () => ({ admin: true, superAdmin: true }),
  adminUsage: () => ({ at: iso(), today: ymd(), days: Array.from({ length: 30 }, (_, i) => ({ day: ymd(-i), ferga: 120 + ((i * 37) % 90), selive: 40 + ((i * 23) % 50) })) }),
  adminTickets: () => ({ at: iso(), events: [adminEvent] }),
  adminUsers: () => ({ at: iso(), users: PEOPLE.map((p, i) => ({ ...p, platform: i % 2 ? "web" : "ios", providers: "google.com", created: iso(-90 - i), last: iso(-i), returned: true, hasDoc: true, push: i < 3, ios: 1, other: 0, pushAt: iso(-i), commute: i === 0, prefs: "news, events", events: i, birthday: i === 0, photo: false, moji: false, verified: true, disabled: false })) }),
  adminPermissions: () => ({ at: iso(), people: PEOPLE.map((p, i) => ({ ...p, superAdmin: i === 0, admin: i < 2 ? { reports: null } : null, roles: i === 2 ? ["urd_admin"] : [], meloydagan: i === 1, scans: i === 3 ? [{ id: "a0", title: "Julekonsert" }] : [] })), events: [{ id: "a0", title: "Julekonsert i Meløy kirke", date: iso(2) }] }),
  adminFindPeople: () => ({ people: PEOPLE.map((p) => ({ uid: p.uid, name: p.name, email: p.email })) }),
  adminSetGrant: () => ({ ok: true }),
  askMeloya: () => ({ reply: "Neste ferge fra Ørnes går om 25 minutter.", text: "Neste ferge fra Ørnes går om 25 minutter.", blocks: [{ type: "text", text: "Neste ferge fra Ørnes går om 25 minutter." }] }),
  quizStatus: () => ({ start: ymd(0), end: ymd(9), today: ymd(0), date: ymd(0), preview: false, questions: null, problem: null, chosen: [], score: 0, done: false }),
  quizStart: () => ({ questions: [{ question: "Hva er kommunesenteret i Meløy?", answers: ["Ørnes", "Glomfjord", "Reipå"], correct: 0, explanation: "Ørnes er kommunesenteret." }, { question: "Hvilken isbre ligger i kommunen?", answers: ["Jostedalsbreen", "Svartisen", "Folgefonna"], correct: 1 }], chosen: [], score: 0, done: false }),
  quizAnswer: () => ({ ok: true }),
  quizRanking: () => ({ players: 24, top: PEOPLE.map((p, i) => ({ rank: i + 1, name: p.name, photo: null, score: 10 - i, me: i === 0 })), me: { rank: 1, name: ME.name, photo: null, score: 10, me: true } }),
  ferryQueue: () => ({ level: "low", takenAt: iso(0, new Date().getHours()), cars: 3 }),
  ferryDeviations: () => ({ deviations: [], items: [] }),
  countUse: () => ({ ok: true }),
};

/** The ferry board as Entur would send it: a few departures for every route. */
const enturStops = () =>
  [...new Set(transportRoutes.map((r) => r.fromStop))].map((id) => ({
    id,
    estimatedCalls: transportRoutes.filter((r) => r.fromStop === id).flatMap((r, ri) =>
      [20, 95, 210, 1500].map((minutes, i) => {
        const time = new Date(Date.now() + (minutes + ri * 7) * 60000).toISOString();
        return { aimedDepartureTime: time, expectedDepartureTime: time, realtime: i === 0, cancellation: i === 2, forBoarding: true, requestStop: i === 1, notices: [], serviceJourney: { id: `${r.id}-${i}`, line: { publicCode: "18-187", transportMode: r.mode === "bus" ? "bus" : "water" }, notices: [] }, serviceJourneyEstimatedCalls: { next: [{ forAlighting: true, cancellation: false, requestStop: false, notices: [], quay: { stopPlace: { id: r.toStop } } }] } };
      }),
    ),
  }));

const openMeteo = () => {
  const hour = (h: number) => {
    const d = new Date(Date.now() + h * 3600_000);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:00`;
  };
  return {
    current: { time: hour(0), temperature_2m: 4, apparent_temperature: 1, weather_code: 3, wind_speed_10m: 6, wind_direction_10m: 220, wind_gusts_10m: 9, precipitation: 0, relative_humidity_2m: 82, is_day: 1 },
    hourly: { time: Array.from({ length: 48 }, (_, i) => hour(i)), temperature_2m: Array.from({ length: 48 }, (_, i) => 3 + (i % 4)), weather_code: Array.from({ length: 48 }, (_, i) => (i % 5 ? 3 : 61)), precipitation_probability: Array.from({ length: 48 }, (_, i) => (i % 5 ? 10 : 60)) },
    daily: { temperature_2m_max: [6, 5], temperature_2m_min: [1, 0], sunrise: [`${ymd(0)}T10:45`, `${ymd(1)}T10:46`], sunset: [`${ymd(0)}T13:05`, `${ymd(1)}T13:04`], uv_index_max: [0.2, 0.2] },
  };
};

/** Answers for fetch(), matched against the start of the path or the host. */
export const http: [RegExp, () => unknown][] = [
  [/\/api\/transport/, () => ({ fetchedAt: iso(), today: ymd(), tomorrow: ymd(1), routes: new Proxy({}, { get: (_, k) => (typeof k === "string" ? departures(k.length % 5) : undefined), has: () => true }) })],
  [/\/api\/quiz/, () => ({ date: ymd(), questions: callables.quizStart(null) && [{ question: "Hva er kommunesenteret i Meløy?", answers: ["Ørnes", "Glomfjord", "Reipå"], options: ["Ørnes", "Glomfjord", "Reipå"], correctIndex: 0 }] })],
  [/\/api\/views/, () => ({ views: 128, count: 128 })],
  [/\/api\/news\/unread/, () => ({ count: 2, unread: 2 })],
  [/\/api\/os-positions/, () => ({ vessels: [], positions: [] })],
  [/api\.entur\.io/, () => ({ data: { stopPlaces: enturStops() } })],
  [/api\.open-meteo\.com\/v1\/forecast.*hourly/, () => openMeteo()],
  [/open-meteo|met\.no|yr\.no/, () => ({ current: { temperature_2m: 4, weather_code: 3, wind_speed_10m: 6 }, current_weather: { temperature: 4, weathercode: 3, windspeed: 6 }, properties: { timeseries: [{ time: iso(), data: { instant: { details: { air_temperature: 4, wind_speed: 6, wind_from_direction: 220 } }, next_1_hours: { summary: { symbol_code: "partlycloudy_day" }, details: { precipitation_amount: 0 } } } }] } })],
];
