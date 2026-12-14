import Image from "next/image";
import Link from "next/link";

const ExploreComponent = () => {
  return (
    <div className="">
      <div className="flex flex-col md:flex-row p-4 gap-8 w-full max-w-screen-xl mx-auto">
        {/* Left Section */}
        <Link
          href="/bursdag"
          className="flex-1 flex flex-col items-center justify-center p-6 md:p-10 bg-white  transition-shadow shadow-md hover:shadow-lg dark:bg-[#153a37] rounded-lg"
        >
          <h2 className="text-xl md:text-2xl mb-4 text-center">
            Bursdagsliste
          </h2>
          <span className="material-symbols-outlined text-[40px] md:text-[80px]">
            celebration
          </span>

          <p className="text-sm md:text-lg text-center mt-4">
            Se hvem som har bursdag!
          </p>
        </Link>

        {/* Right Section */}
        <Link
            href="/booking"
            className="flex-1 flex flex-col items-center justify-center p-6 md:p-10 bg-white transition-shadow shadow-md hover:shadow-lg dark:bg-[#153a37] rounded-lg"
        >
          <h2 className="text-xl md:text-2xl mb-4 text-center">
            Book Fjellheim
          </h2>
          <span className="material-symbols-outlined">
            info
          </span>
          <p className="text-sm md:text-lg text-center mt-4">
            Besøk vår hytte på fjellet!
          </p>
        </Link>
      </div>
      <div className="flex flex-col md:flex-row p-4 gap-8 w-full max-w-screen-xl mx-auto">
        {/* Left Section */}
        <Link
          href="/historie"
          className="flex-1 flex flex-col items-center justify-center p-6 md:p-10 bg-white  transition-shadow shadow-md hover:shadow-lg dark:bg-[#153a37] rounded-lg"
        >
          <h2 className="text-xl md:text-2xl mb-4 text-center">
            Opplev øyas historie
          </h2>
          <span className="material-symbols-outlined text-[40px] md:text-[80px]">
            hourglass
          </span>

          <p className="text-sm md:text-lg text-center mt-4">
            Se gjennom historiske bilder og informasjon!
          </p>
        </Link>

        {/* Right Section */}
        <Link
          href="/stedsnavn"
          className="flex-1 flex flex-col items-center justify-center p-6 md:p-10 bg-white transition-shadow shadow-md hover:shadow-lg dark:bg-[#153a37] rounded-lg"
        >
          <h2 className="text-xl md:text-2xl mb-4 text-center">
            Se navnetkartet
          </h2>
          <span className="material-symbols-outlined text-[40px] md:text-[80px]">
            map_search
          </span>
          <p className="text-sm md:text-lg text-center mt-4">
            Alt har et navn!
          </p>
        </Link>
      </div>
      <div className="flex flex-col md:flex-row p-4 gap-8 w-full max-w-screen-xl mx-auto">
        {/* Left Section */}
        <Link
          href="/carpool"
          className="flex-1 flex flex-col items-center justify-center p-6 md:p-10 bg-white  transition-shadow shadow-md hover:shadow-lg dark:bg-[#153a37] rounded-lg"
        >
          <h2 className="text-xl md:text-2xl mb-4 text-center">Samkjøring</h2>
          <span className="material-symbols-outlined">directions_car</span>

          <p className="text-sm md:text-lg text-center mt-4">
            Del pendlerturen din med dine med-øyboere!
          </p>
        </Link>

        {/* Right Section */}
        <Link
          href="/pdf-builder"
          className="flex-1 flex flex-col items-center justify-center p-6 md:p-10 bg-white transition-shadow shadow-md hover:shadow-lg dark:bg-[#153a37] rounded-lg"
        >
          <h2 className="text-xl md:text-2xl mb-4 text-center">Plakatbygger</h2>
          <span className="material-symbols-outlined">picture_as_pdf</span>

          <p className="text-sm md:text-lg text-center mt-4">
            Lag plakater og infoskriv!
          </p>
        </Link>
      </div>
    </div>
  );
};

export default ExploreComponent;
