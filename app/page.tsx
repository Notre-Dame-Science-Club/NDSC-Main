import NDSCBot from "@/components/NDSCBot";
import Opening from "./_components/tidal/Opening";
import Glance from "./_components/tidal/Glance";
import Activities from "./_components/tidal/Activities";
import CampusArchive from "./_components/tidal/CampusArchive";
import Departments from "./_components/tidal/Departments";
import Interviews from "./_components/tidal/Interviews";
import MediaCalendar from "./_components/tidal/MediaCalendar";
import Readers from "./_components/tidal/Readers";
import Instruments from "./_components/tidal/Instruments";
import Tidal from "./_components/tidal/Tidal";
import "./_components/tidal/fonts.css";
import "./_components/tidal/tidal.css";

export default function HomePage() {
  return (
    <>
      <Tidal>
        <Instruments />
        <Opening />
        <Glance />
        <Activities />
        <CampusArchive />
        <Departments />
        <Interviews />
        <MediaCalendar />
        <Readers />
      </Tidal>
      <NDSCBot />
    </>
  );
}
