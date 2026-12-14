/** Ready-made props for the examples. All fictional. */
import { photo } from "../mocks/art";
import { at, iso, ME, ymd, BODY } from "../mocks/data";

export { photo, at, iso, ME, ymd, BODY };

export const news = { _id: "n0", title: "Ny båtrute fra Ørnes til sommeren", slug: "sak-0", publishedAt: iso(-1), excerpt: "Ruten skal etter planen gå tre dager i uken gjennom hele sommeren.", kategori: "Samferdsel", mainImageUrl: photo(0), journalist: { name: ME.name } };
export const newsList = [news, { ...news, _id: "n1", slug: "sak-1", title: "Julemarked i Glomfjord på lørdag", kategori: "Kultur", mainImageUrl: photo(1) }, { ...news, _id: "n2", slug: "sak-2", title: "Dugnad på havna ga ny flytebrygge", kategori: "Næring", mainImageUrl: photo(3) }];
export const events = [
  { _id: "a0", _originalId: "a0", occurrenceId: "a0", title: "Julekonsert i Meløy kirke", location: "Meløya", occurrenceDate: at(2), date: iso(2), endTime: iso(2, 21), imageUrl: photo(1), description: "Alle er velkomne." },
  { _id: "a1", _originalId: "a1", occurrenceId: "a1", title: "Romjulsturnering", location: "Ørnes", occurrenceDate: at(9), date: iso(9, 12), imageUrl: photo(2) },
] as any[];
export const trip = { id: "trip0", from: "Meløysund", to: "Bodø", date: ymd(1), time: "08:00", arrivalTime: "09:30", seats: 3, note: "Plass til litt bagasje.", coverImageUrl: photo(0), ownerId: "u2", ownerName: "Ola Hansen", joinedUserIds: ["u3"] } as any;
export const need = { id: "need0", from: "Meløygården", to: "Ørnes", date: ymd(2), time: "15:30", seatsNeeded: 2, note: "Kan bidra med bensin.", ownerId: "u3", ownerName: "Nina Berg", phoneNumber: "00 00 00 00" } as any;
export const publicUsers = new Map([["u2", { displayName: "Ola Hansen" }], ["u3", { displayName: "Nina Berg" }], ["me", { displayName: ME.name }]]);
export const place = { _id: "l0", title: "Skolten", name: "Skolten", slug: "sted-0", description: "Et fint sted å stoppe, med utsikt mot Svartisen.", address: "Havneveien 1, 8150 Ørnes", phone: "00 00 00 00", latitude: 66.86, longitude: 13.7, imageUrl: photo(0), image: { url: photo(0) }, mainImageUrl: photo(0), category: "Tur", kategori: { _id: "kat-0", title: "Tur", slug: "tur" } } as any;
export const places = [0, 1, 2].map((i) => ({ ...place, _id: `l${i}`, title: ["Skolten", "Meløy kirke", "Bolga havn"][i], name: ["Skolten", "Meløy kirke", "Bolga havn"][i], imageUrl: photo(i), image: { url: photo(i) }, mainImageUrl: photo(i), latitude: 66.86 + i * 0.01 }));
export const info = { _id: "li0", title: "Lege og helse", slug: "info-0", description: "Åpningstider og kontakt.", imageUrl: photo(2), mainImageUrl: photo(2) } as any;
export const listing = { id: "ad0", tittel: "Robåt selges", beskrivelse: "Pent brukt. Hentes etter avtale.", pris: 12000, type: "SELGE", kategori: "SPORT", bildeUrl: photo(3), eierId: "me", eierNavn: ME.name, telefon: "00 00 00 00", opprettet: at(-2) } as any;
export const historyEntry = { id: "h0", tittel: "Dampskipskaia", beskrivelse: "Fortalt av de eldste i bygda.", dato: "1931-01-01", kategori: "MELOYSUND", bildeUrls: [photo(1)], eierId: "me", eierNavn: ME.name } as any;
export const tickets = [{ id: "t0", holder: ME.name, email: ME.email, items: [{ type: "Voksen", qty: 2, price: 150 }], count: 2, price: 300, status: "valid" as const, boughtAt: iso(-3), usedAt: null, scannedBy: null }, { id: "t1", holder: "Ola Hansen", email: "ola@example.no", items: [{ type: "Barn", qty: 1, price: 50 }], count: 1, price: 50, status: "used" as const, boughtAt: iso(-4), usedAt: iso(0), scannedBy: ME.name }];
export const person = { uid: "u2", name: "Ola Hansen", email: "ola@example.no", superAdmin: false, admin: { reports: null }, roles: ["urd_admin"], meloydagan: false, scans: [] };
export const grantEvents = [{ id: "a0", title: "Julekonsert i Meløy kirke", date: iso(2) }];
export const chatBlocks = [
  { type: "ferry", items: [{ id: "ornes", stop: "Ørnes", departures: [{ time: "14:30", day: "i dag", destination: "Meløya", realtime: true, cancelled: false, requestStop: false }, { time: "16:10", day: "i dag", destination: "Bolga", realtime: false, cancelled: false, requestStop: true }] }] },
] as any[];
export const image = { asset: { url: photo(2), _ref: "img-2" }, alt: "Tegnet landskap", caption: "Bildetekst" };
