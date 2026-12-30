import { ArrowRight } from 'lucide-react';
import { ASSET_IMAGES } from '../data/seedData';
import { SafeImage } from './SafeImage';

interface WelcomeScreenProps {
  onGetStarted: () => void;
  onSignIn: () => void;
  onTryDemo: () => void;
}

const METRICS = [
  { value: '32%', label: 'Less water per acre', note: 'Measured across drip-irrigated blocks' },
  { value: '4 Zones', label: 'Independent valve control', note: 'Per-block moisture thresholds' },
  { value: '±1.2%', label: 'Probe moisture accuracy', note: 'Subsurface soil telemetry' },
  { value: '24/7', label: 'Automated field alerts', note: 'Rain, moisture & cistern levels' },
];

const CAPABILITIES = [
  {
    number: '01.',
    id: 'monitor',
    title: 'Live Soil Health Monitor',
    description:
      'Track volumetric moisture, root-zone temperature, pH, electrical conductivity, and wireless probe battery health across every sugarcane block in real time.',
    detail: 'Updates automatically every 3 seconds when live monitoring is enabled.',
  },
  {
    number: '02.',
    id: 'schedule',
    title: 'Adaptive Irrigation Schedules',
    description:
      'Plan recurring drip cycles by block, growth stage, and moisture floor. Start any valve on demand, pause during wet weeks, or adjust duration without leaving the screen.',
    detail: 'Moisture-triggered cycles automatically stop once target saturation is reached.',
  },
  {
    number: '03.',
    id: 'reports',
    title: 'Water Usage Reports',
    description:
      'Compare daily and weekly consumption against your target water budget. Review zone-level volume breakdowns, rain savings, and export complete CSV logs.',
    detail: 'Tracks every scheduled run, manual override, and rain-skipped event.',
  },
  {
    number: '04.',
    id: 'alerts',
    title: 'Real-Time Field Alerts',
    description:
      'Receive immediate notifications when root-zone moisture drops below critical thresholds, rain is detected overhead, or the main cistern falls below reserve.',
    detail: 'Configure custom alert limits and automatic rain skip behavior per farm.',
  },
];

export function WelcomeScreen({ onGetStarted, onSignIn, onTryDemo }: WelcomeScreenProps) {
  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#142018]">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-[#DDE2DA] bg-[#F6F7F4]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4 md:px-10">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-[#142018] whitespace-nowrap shrink-0"
          >
            CaneCare
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#4E5F54] md:flex">
            <a
              href="#monitor"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#142018] hover:underline hover:underline-offset-4"
            >
              Monitor
            </a>
            <a
              href="#schedule"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#142018] hover:underline hover:underline-offset-4"
            >
              Schedule
            </a>
            <a
              href="#reports"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#142018] hover:underline hover:underline-offset-4"
            >
              Reports
            </a>
            <a
              href="#alerts"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#142018] hover:underline hover:underline-offset-4"
            >
              Alerts
            </a>
          </nav>

          <button
            type="button"
            onClick={onSignIn}
            className="shrink-0 whitespace-nowrap rounded-lg bg-[#1A6B3C] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#145630]"
          >
            Sign In
          </button>
        </div>
      </header>

      <main id="top">
        {/* Balanced 2-Column Hero Split */}
        <section className="mx-auto max-w-[1280px] px-6 pb-12 pt-10 md:px-10 md:pb-16 md:pt-14">
          <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-[#1A6B3C]">
                Sugarcane Precision Irrigation
              </p>
              <h1
                className="mt-4 font-display font-semibold tracking-tight text-[#142018] [text-wrap:balance]"
                style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.75rem)', lineHeight: 1.06 }}
              >
                Water every sugarcane row only when the soil asks for it.
              </h1>
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[#4E5F54]">
                CaneCare unifies live soil moisture probes, block-level drip schedules, water
                budget reporting, and instant rainfall or cistern alerts inside one clear farm
                workspace.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#1A6B3C] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#145630]"
                >
                  Create Farm Account
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={onTryDemo}
                  className="min-h-[44px] whitespace-nowrap shrink-0 text-sm font-medium text-[#142018] underline decoration-[#142018]/30 underline-offset-4 transition-colors hover:text-[#1A6B3C] hover:decoration-[#1A6B3C]"
                >
                  Explore Demo Farm
                </button>
              </div>

              <p className="mt-5 text-xs text-[#6A7B70]">
                Greenleaf Estates demo ready · Runs locally in your browser · No setup required
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-[300px] overflow-hidden rounded-xl border border-[#DDE2DA] bg-[#EFF2EC] sm:h-[380px] lg:h-full lg:min-h-[440px]">
                <SafeImage
                  src={ASSET_IMAGES.heroField}
                  alt="Rows of sunlit sugarcane irrigated by precision drip lines at dawn"
                  className="h-full w-full object-cover"
                  fallbackLabel="Sugarcane Field View"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D1610]/80 via-[#0D1610]/35 to-transparent p-6">
                  <p className="text-xs font-medium text-white/80">
                    Greenleaf Estates · 42 acres · 4 active drip blocks
                  </p>
                  <p className="mt-1 font-mono text-sm text-white tabular-nums">
                    Avg. root moisture 51.6% · Soil temp 27.7°C · Tank reserve 74%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-Column Proof Strip */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-y border-[#DDE2DA] py-8 md:grid-cols-4 md:gap-8">
            {METRICS.map((item) => (
              <div key={item.label} className="min-w-0">
                <p className="font-mono text-2xl font-semibold tracking-tight text-[#142018] tabular-nums md:text-3xl">
                  {item.value}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#142018]">{item.label}</p>
                <p className="mt-0.5 text-xs text-[#6A7B70]">{item.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Asymmetric Capabilities & Hardware Grounding */}
        <section className="mx-auto max-w-[1280px] px-6 py-12 md:px-10 md:py-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-[#1A6B3C]">How CaneCare works</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#142018] [text-wrap:balance]">
                Built for the daily rhythm of sugarcane cultivation.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#4E5F54]">
                From germination through grand growth and ripening, each cane stage carries a
                different moisture demand. CaneCare turns raw probe data into clear irrigation
                decisions.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <div className="overflow-hidden rounded-xl border border-[#DDE2DA] bg-white">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFF2EC]">
                    <SafeImage
                      src={ASSET_IMAGES.sensorProbe}
                      alt="Wireless soil moisture probe installed beside young sugarcane shoots"
                      className="h-full w-full object-cover"
                      fallbackLabel="Soil Moisture Sensor"
                    />
                  </div>
                  <div className="px-4 py-3 text-xs text-[#4E5F54]">
                    Subsurface probe CC-S101 · Clay Loam · North Ratoon Block
                  </div>
                </div>
                <div className="overflow-hidden rounded-xl border border-[#DDE2DA] bg-white">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFF2EC]">
                    <SafeImage
                      src={ASSET_IMAGES.valveStation}
                      alt="Water storage tank and precision drip irrigation manifold beside sugarcane rows"
                      className="h-full w-full object-cover object-bottom"
                      fallbackLabel="Reservoir & Valve Manifold"
                    />
                  </div>
                  <div className="px-4 py-3 text-xs text-[#4E5F54]">
                    Reservoir A (50,000 L) · 4-zone pressure-regulated manifold
                  </div>
                </div>
              </div>
            </div>

            <div className="divide-y divide-[#DDE2DA] border-y border-[#DDE2DA] lg:col-span-7 lg:self-start">
              {CAPABILITIES.map((cap) => (
                <article key={cap.id} id={cap.id} className="scroll-mt-24 py-8">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-5">
                    <span className="font-mono text-sm font-medium text-[#1A6B3C] tabular-nums shrink-0">
                      {cap.number}
                    </span>
                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#142018]">
                        {cap.title}
                      </h3>
                      <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[#4E5F54]">
                        {cap.description}
                      </p>
                      <p className="mt-3 text-xs font-medium text-[#6A7B70]">{cap.detail}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Action Band */}
        <section className="mx-auto max-w-[1280px] px-6 pb-20 pt-8 md:px-10">
          <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-[#DDE2DA] bg-white px-8 py-10 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#142018]">
                Ready to monitor your fields with CaneCare?
              </h2>
              <p className="mt-1.5 text-sm text-[#4E5F54]">
                Set up your farm profile in under a minute or inspect the pre-loaded Greenleaf
                Estates workspace.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={onSignIn}
                className="min-h-[44px] whitespace-nowrap rounded-lg border border-[#DDE2DA] bg-white px-5 py-2.5 text-sm font-medium text-[#142018] transition-colors hover:bg-[#EFF2EC]"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={onGetStarted}
                className="min-h-[44px] whitespace-nowrap rounded-lg bg-[#1A6B3C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#145630]"
              >
                Get Started
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DDE2DA] bg-[#F6F7F4]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-6 py-8 text-xs text-[#6A7B70] sm:flex-row sm:items-center md:px-10">
          <span className="font-display text-sm font-semibold text-[#142018]">CaneCare</span>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#monitor" className="hover:text-[#142018]">
              Monitor
            </a>
            <a href="#schedule" className="hover:text-[#142018]">
              Schedule
            </a>
            <a href="#reports" className="hover:text-[#142018]">
              Reports
            </a>
            <a href="#alerts" className="hover:text-[#142018]">
              Alerts
            </a>
          </div>
          <span>© {new Date().getFullYear()} CaneCare Irrigation Systems</span>
        </div>
      </footer>
    </div>
  );
}
