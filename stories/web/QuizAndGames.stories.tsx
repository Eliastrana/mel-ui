import type { Meta } from "@storybook/react-native-web-vite";
import Julequiz from "@web/components/julequiz/Julequiz";
import JulequizCard from "@web/components/julequiz/JulequizCard";
import { Snow, Confetti } from "@web/components/julequiz/Effects";
import Leaderboard from "@web/components/quiz/Leaderboard";
import QuizAd from "@web/components/quiz/QuizAd";
import ScoreboardList from "@web/components/quiz/ScoreboardList";
import ReiseguideAd from "@web/components/reiseguide/ReiseguideAd";
import GuideView from "@web/components/reiseguide/GuideView";
import SkiJumpGame from "@web/components/ski/SkiJumpGame";
import SnowmanGameAd from "@web/components/ski/SnowmanGameAd";
import StillefjerdingFrontpageModal from "@web/components/stillefjerding/StillefjerdingFrontpageModal";
import LabyrinthScoreboard from "@web/components/paskelabyrint/LabyrinthScoreboard";
import PaskelabyrintPageClient from "@web/components/paskelabyrint/PaskelabyrintPageClient";
import PaskelabyrintBuilderPage from "@web/components/paskelabyrint/PaskelabyrintBuilderPage";
import { State } from "../helpers";
import { BODY, photo, places, ymd } from "../demo";

export default { title: "Website/Quiz, guides and games", parameters: { platform: "web" } } satisfies Meta;

const guide = { _id: "g", title: "En helg på Meløya", slug: "helg", description: "To dager med hav og fjell.", coverImageUrl: photo(0), intro: BODY, steps: [{ title: "Kom deg hit", kind: "transport", body: BODY.slice(0, 1), locations: places.slice(0, 1) }, { title: "Spis lunsj", kind: "food", body: BODY.slice(2, 3) }] } as any;

export const AdventQuiz = { render: () => <Julequiz /> };
export const AdventQuizCard = { render: () => <JulequizCard /> };
export const Effects = { render: () => <State initial={1}>{(burst, set) => <div className="relative h-96 overflow-hidden rounded-3xl bg-[#06201F]"><button type="button" className="relative m-4 rounded-full bg-white px-4 py-2" onClick={() => set(burst + 1)}>Konfetti</button><Snow /><Confetti burst={burst} /></div>}</State> };
export const WeeklyScores = { render: () => <Leaderboard weekDates={[ymd(-2), ymd(-1), ymd(0)]} todayStr={ymd(0)} /> };
export const QuizInvite = { render: () => <QuizAd /> };
export const Scoreboard = { render: () => <ScoreboardList title="Toppliste" loading={false} emptyText="Ingen ennå" entries={[{ id: "1", userId: "me", displayName: "Kari Nordmann", score: 9 }, { id: "2", userId: "u2", displayName: "Ola Hansen", score: 7 }] as any} getMeta={(e: any) => `${e.score} riktige`} /> };
export const TravelGuideCard = { render: () => <ReiseguideAd /> };
export const TravelGuide = { render: () => <GuideView guide={guide} /> };
export const SkiJump = { render: () => <SkiJumpGame /> };
export const SnowmanInvite = { render: () => <SnowmanGameAd /> };
export const FestivalPopup = { render: () => <StillefjerdingFrontpageModal /> };
export const MazeScores = { render: () => <LabyrinthScoreboard labyrinthDate={ymd(0)} /> };
export const Maze = { render: () => <PaskelabyrintPageClient /> };
export const MazeBuilder = { render: () => <PaskelabyrintBuilderPage /> };
