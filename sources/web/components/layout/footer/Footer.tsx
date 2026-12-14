import ExploreComponent from "@/components/layout/footer/ExploreComponent";
import Link from "next/link";
import ViewCounter from "@/components/ViewCounter";

const Footer = () => {
  const currentYear = new Date().getFullYear(); // Get the current year dynamically

  return (
    <footer className="dark:bg-[#0f2f2d] bg-gray-100 dark:text-white py-4 text-center border-t">
      <div className="container mx-auto my-20">
        <ExploreComponent />
      </div>

      <h1 className="text-5xl font-bold mt-20 mb-4">Meløya.no</h1>

      <h2 className="mt-2 mb-2">Driftes av Meløy Grendeutvalg</h2>

      <div className="flex justify-center space-x-4 mb-10">
        <a
          className="text-gray-500 hover:underline"
          href="mailto:grendeutvalget@meloya.no?subject=Spørsmål%20eller%20tilbakemeldinger"
        >
          Kontakt oss hvis du har informasjon eller tilbakemeldinger
        </a>
      </div>

      <p>&copy; {currentYear} Meloya.no</p>

      <div className="flex flex-col">
        <a
          className="text-xl font-semibold hover:underline"
          href="http://www.eliastrana.no"
        >
          Utviklet av Elias Tvenning Trana
        </a>


          <div className="flex justify-center mt-4">
          <ViewCounter
              displayCounterId="global:site"
              incrementCounters={["global:site", "page:/"]}
          />
          </div>


        <Link
          href={"/devlog"}
          className="text-neutral-500 hover:underline mt-6  "
        >
          <time className="font-mono tracking-[0.1em]">DevLog</time>
        </Link>
      </div>

      <p className="text-sm mt-10 flex-col p-2">
        Er du ansvarlig for noe på denne siden og ønsker å endre noe? Ta kontakt
        med meg på:
        <a
          className="text-gray-500 hover:underline ml-1"
          href="mailto:post@example.no?subject=Endringsforespørsel"
        >
          post@example.no
        </a>
      </p>
    </footer>
  );
};

export default Footer;
