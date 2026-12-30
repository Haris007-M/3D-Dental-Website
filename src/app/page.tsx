import { Booking } from "@/components/booking";
import { Film } from "@/components/film";
import { Header } from "@/components/header";
import { Footer, Questions, Visit } from "@/components/sections";
import { Treatments } from "@/components/treatments";
import { Whitening } from "@/components/whitening";

export default function Home() {
  return (
    <>
      <a href="#treatments" className="skip">Skip the intro</a>
      <Header />
      <main>
        <Film />
        <Treatments />
        <Whitening />
        <Visit />
        <Questions />
        <Booking />
      </main>
      <Footer />
    </>
  );
}
