import { About, Contact, Footer, Hero, Leadership, WhatsApp } from "@/components/content";
import { Services } from "@/components/services-grid";
import { Header } from "@/components/header";
import { MarketProvider, Ticker } from "@/components/markets";
import { ShareTape } from "@/components/share-tape";
import { RateStrip, RatesBoard } from "@/components/rates";
import { getMarkets } from "@/lib/markets";
import { getRates } from "@/lib/rates";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [markets, rates] = await Promise.all([getMarkets(), getRates()]);

  return (
    <MarketProvider initial={markets}>
      <div className="topbar">
        <Header />
        <Ticker />
      </div>
      <section className="desk" id="markets">
        <div className="wrap">
          <ShareTape />
          <RateStrip initial={rates} />
        </div>
      </section>
      <main>
        <Hero />
        <About />
        <Services />
        <Leadership />
        <RatesBoard initial={rates} />
        <Contact />
      </main>
      <Footer />
      <WhatsApp />
    </MarketProvider>
  );
}
