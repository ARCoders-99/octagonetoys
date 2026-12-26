import Link from "next/link";
import NewArrivalsCarousel from "@/components/storefront/NewArrivalsCarousel";
import CategoryCarousel from "@/components/storefront/CategoryCarousel";
import CollectionsCarousel from "@/components/storefront/CollectionsCarousel";
import ReviewsCarousel from "@/components/storefront/ReviewsCarousel";
import HeroSlider from "@/components/storefront/HeroSlider";
import WelcomeSection from "@/components/storefront/WelcomeSection";
import { ARRIVED_TODAY_COLLECTION_SLUG } from "@/lib/constants";
import {
  getActiveCollections,
  getApprovedReviews,
  getFeaturedProducts,
  getNewArrivals,
  getProductsForCollectionSection,
  getStorefrontCategories,
} from "@/lib/server/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Toys that spark big imaginations",
  description:
    "Shop safe, fun and imaginative toys for every age. Explore categories, shop by age, discover new arrivals and browse collections with fast delivery across Pakistan.",
};

const AGE_BUCKETS = [
  { value: "0-1", age: "0 – 1", label: "Babies", color: "#f59e0b" },
  { value: "1-3", age: "1 – 3", label: "Toddlers", color: "#3b82f6" },
  { value: "3-6", age: "3 – 6", label: "Preschool", color: "#22c55e" },
  { value: "6-plus", age: "6+", label: "Big kids", color: "#a855f7" },
];

// These collection slugs are the admin-controlled sources for the three
// homepage product carousels. Each section is hidden when its collection is empty.
const HOME_COLLECTION_SLUGS = {
  arrivedToday: ARRIVED_TODAY_COLLECTION_SLUG,
  playHouses: "play-houses-and-tent",
  funToys: "fun-toys",
};

export default async function HomePage() {
  let featured = [];
  // Kept only as the hero fallback when there are no collections with images.
  let arrivals = [];
  let collections = [];
  let categories = [];
  let reviews = [];
  let arrivedToday = [];
  let playHouses = [];
  let funToys = [];

  try {
    const result = await Promise.all([
      getFeaturedProducts(8),
      getNewArrivals(8),
      getActiveCollections({ limit: 8, imageOnly: true }),
      getStorefrontCategories({ limit: 30 }),
      getApprovedReviews(12),
      getProductsForCollectionSection(HOME_COLLECTION_SLUGS.arrivedToday),
      getProductsForCollectionSection(HOME_COLLECTION_SLUGS.playHouses),
      getProductsForCollectionSection(HOME_COLLECTION_SLUGS.funToys),
    ]);
    featured = result[0];
    arrivals = result[1];
    collections = result[2];
    categories = result[3];
    reviews = result[4];
    arrivedToday = result[5];
    playHouses = result[6];
    funToys = result[7];
  } catch (error) {
    console.error("Home page data error:", error.message);
  }

  const heroSlides = collections.slice(0, 5).map((collection) => ({
    id: collection._id,
    image: collection.image,
    title: collection.name,
    description:
      collection.description ||
      "Safe, imaginative, screen-free toys selected by real parents — delivered fast across Pakistan.",
    href: `/collections/${collection.slug}`,
  }));

  if (heroSlides.length === 0) {
    const heroProduct = featured[0] || arrivals[0];
    heroSlides.push({
      id: heroProduct?._id || "fallback",
      image: heroProduct?.images?.[0]?.url || "",
      title: heroProduct?.name || "Big Fun For Little Humans",
      description:
        heroProduct?.description ||
        "Safe, imaginative, screen-free toys selected by real parents — delivered fast across Pakistan.",
      href: heroProduct ? `/product/${heroProduct.slug}` : "/shop",
    });
  }

  return (
    <div>
      {/* ── Explore categories ─────────────────────────────────────────── */}
      <CategoryCarousel categories={categories} />

      {/* ── Hero slider ─────────────────────────────────────────────────── */}
      <HeroSlider slides={heroSlides} />

      {/* ── Shop by age ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-[1400px] px-4 pb-8 pt-3 sm:px-6 sm:py-10 lg:px-8">
        <div className="text-center">
          <div className="mb-[7px] sm:mb-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#ffd0e2] bg-[#ffe4ef] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#ff3f7f]">
              Age wise toys
            </span>
          </div>
          <h2 className="mt-0 text-[25px] font-black tracking-tight text-[#1b1b3a] sm:mt-4 sm:text-3xl">
            Shop by <span className="text-[#ff3f7f]">Age</span>
          </h2>
          <p className="mt-2 text-sm italic text-slate-500">
            Every toy, perfectly matched to your child&apos;s stage
          </p>
        </div>

        <div className="mt-8 grid grid-cols-4 justify-center justify-items-center gap-x-2 gap-y-6 sm:grid-cols-[repeat(4,auto)] sm:gap-x-3 sm:gap-y-6 lg:gap-x-6 lg:gap-y-10">
          {AGE_BUCKETS.map((bucket) => (
            <Link
              key={bucket.value}
              href={`/shop?age=${bucket.value}`}
              className="group flex flex-col items-center text-center"
            >
              <span
                className="grid h-16 w-16 place-items-center rounded-full text-white shadow-lg transition duration-300 group-hover:-translate-y-1 group-hover:scale-105 sm:h-28 sm:w-28 lg:h-36 lg:w-36"
                style={{ backgroundColor: bucket.color, boxShadow: `0 14px 30px -12px ${bucket.color}` }}
              >
                <span className="flex flex-col items-center leading-none">
                  <span className="text-lg font-black sm:text-2xl lg:text-3xl">{bucket.age}</span>
                  <span className="mt-0.5 text-[8px] font-black uppercase tracking-[0.18em] sm:mt-1 sm:text-[9px] sm:tracking-[0.22em] lg:text-[10px]">Years</span>
                </span>
              </span>
              <span className="mt-2 text-[11px] font-bold text-slate-800 group-hover:text-amber-600 sm:mt-2 sm:text-xs lg:mt-3 lg:text-sm">
                {bucket.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Check what arrived today collection ─────────────────────────── */}
      {arrivedToday.length > 0 && (
        <section className="bg-amber-50/40">
          <div className="mx-auto max-w-[1400px] px-4 pb-3 pt-2 sm:px-6 sm:py-4 lg:px-8 lg:py-6">
            <div className="text-center">
              <div className="mb-[7px] sm:mb-0">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#ffd0e2] bg-[#ffe4ef] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#ff3f7f]">
                  New arrivals
                </span>
              </div>
              <h2 className="mt-0 text-2xl font-black tracking-tight text-[#1b1b3a] sm:mt-4 sm:text-3xl">
                Check What <span className="text-[#ff3f7f]">Arrived</span> Today
              </h2>
              <p className="mt-2 text-sm italic text-slate-500">
                Little Luxuries That Make Every Day Better
              </p>
            </div>

            <NewArrivalsCarousel products={arrivedToday} />

            <div className="mt-9 flex justify-center">
              <Link
                href="/new-arrivals"
                className="inline-flex items-center gap-1.5 rounded-full bg-toy-orange px-6 py-3 text-[11px] font-black uppercase tracking-[0.12em] text-white shadow-sm transition hover:bg-toy-orange-deep sm:gap-2 sm:px-7 sm:py-4 sm:text-xs"
              >
                View all
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Play houses & tent collection ───────────────────────────────── */}
      {playHouses.length > 0 && (
        <section className="bg-amber-50/40">
          <div className="mx-auto max-w-[1400px] px-4 pb-3 pt-2 sm:px-6 sm:py-4 lg:px-8 lg:py-6">
            <div className="text-center">
              <div className="mb-[7px] sm:mb-0">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#ffd0e2] bg-[#ffe4ef] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#ff3f7f]">
                  Play Time
                </span>
              </div>
              <h2 className="mt-0 text-2xl font-black tracking-tight text-[#1b1b3a] sm:mt-4 sm:text-3xl">
                Play Houses <span className="text-[#ff3f7f]">&amp; Tent</span>
              </h2>
              <p className="mt-2 text-sm italic text-slate-500">
                The Favourite Play Spot
              </p>
            </div>

            <NewArrivalsCarousel products={playHouses} />

            <div className="mt-9 flex justify-center">
              <Link
                href={`/collections/${HOME_COLLECTION_SLUGS.playHouses}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-toy-orange px-6 py-3 text-[11px] font-black uppercase tracking-[0.12em] text-white shadow-sm transition hover:bg-toy-orange-deep sm:gap-2 sm:px-7 sm:py-4 sm:text-xs"
              >
                View all
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Fun toys collection ─────────────────────────────────────────── */}
      {funToys.length > 0 && (
        <section className="bg-amber-50/40">
          <div className="mx-auto max-w-[1400px] px-4 pb-3 pt-2 sm:px-6 sm:py-4 lg:px-8 lg:py-6">
            <div className="text-center">
              <div className="mb-[7px] sm:mb-0">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#ffd0e2] bg-[#ffe4ef] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#ff3f7f]">
                  Kids Favourite
                </span>
              </div>
              <h2 className="mt-0 text-2xl font-black tracking-tight text-[#1b1b3a] sm:mt-4 sm:text-3xl">
                Fun <span className="text-[#ff3f7f]">Toys</span>
              </h2>
              <p className="mt-2 text-sm italic text-slate-500">
                Best items for every Kid
              </p>
            </div>

            <NewArrivalsCarousel products={funToys} />

            <div className="mt-9 flex justify-center">
              <Link
                href={`/collections/${HOME_COLLECTION_SLUGS.funToys}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-toy-orange px-6 py-3 text-[11px] font-black uppercase tracking-[0.12em] text-white shadow-sm transition hover:bg-toy-orange-deep sm:gap-2 sm:px-7 sm:py-4 sm:text-xs"
              >
                View all
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      )}

    
      {/* ── Collections ─────────────────────────────────────────────────── */}
      {collections.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 pt-3 pb-6 sm:px-6 sm:pt-6 sm:pb-8 lg:px-8">
          <div className="flex flex-col items-center text-center">
            <div className="mb-[7px] sm:mb-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#ffd0e2] bg-[#ffe4ef] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#ff3f7f]">
                All collections
              </span>
            </div>
            <h2 className="mt-0 text-2xl font-black tracking-tight text-[#1b1b3a] sm:mt-4 sm:text-3xl">
              Explore All Our <span className="text-[#ff3f7f]">Collections</span>
            </h2>
            <p className="mt-2 text-sm italic text-slate-500">Discover A World Of Toy</p>
          </div>

          <CollectionsCarousel collections={collections} />

          <div className="mt-8 flex justify-center">
            <Link
              href="/collections"
              className="inline-flex items-center gap-1.5 rounded-full bg-toy-orange px-6 py-3 text-[11px] font-black uppercase tracking-[0.12em] text-white shadow-sm transition hover:bg-toy-orange-deep sm:gap-2 sm:px-7 sm:py-4 sm:text-xs sm:tracking-[0.14em]"
            >
              View All Our Collections
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      )}

      {/* ── Gift help banner ────────────────────────────────────────────── */}
      <section className="mx-auto max-w-[1400px] px-4 pb-6 sm:px-6 sm:pb-8 lg:px-8">
        <div className="flex flex-col items-center gap-5 rounded-3xl bg-toy-purple px-6 py-9 text-center text-white sm:flex-row sm:justify-between sm:px-10 sm:text-left">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-white/80">
              Can&apos;t decide?
            </p>
            <h2 className="mt-1 font-sans text-2xl font-bold tracking-tight sm:text-3xl">
              We&apos;ll help you pick the perfect gift.
            </h2>
            <p className="mt-1 max-w-xl text-sm text-white/85">
              Tell us the child&apos;s age and interests and we&apos;ll suggest toys that are safe,
              fun and actually get played with.
            </p>
          </div>
          <Link
            href="/shop"
            className="shrink-0 rounded-full bg-white px-7 py-3 text-xs font-black uppercase tracking-[0.12em] text-purple-700 shadow-[0_4px_0_0_#3b0764,0_14px_30px_-8px_rgba(0,0,0,0.2)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_6px_0_0_#3b0764,0_20px_38px_-8px_rgba(0,0,0,0.18)] active:translate-y-[4px] active:shadow-[0_0_0_0_#3b0764,0_6px_16px_-6px_rgba(0,0,0,0.14)]"
          >
            Start exploring
          </Link>
        </div>
      </section>

      {/* ── Customer reviews ────────────────────────────────────────────── */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-4 pb-3 pt-2 sm:px-6 sm:pb-6 sm:pt-3 lg:px-8 lg:pb-6">
          <div className="text-center">
            <div className="mb-[7px] sm:mb-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#ffd0e2] bg-[#ffe4ef] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#ff3f7f]">
                Customer reviews
              </span>
            </div>
            <h2 className="mt-0 text-2xl font-black tracking-tight text-[#1b1b3a] sm:mt-4 sm:text-3xl">
              What Parents Are <span className="text-[#ff3f7f]">Saying</span>
            </h2>
            <p className="mt-2 text-sm italic text-slate-500">
              Real words from families across Pakistan
            </p>
          </div>

          <ReviewsCarousel reviews={reviews}>
            <Link
              href="/reviews"
              className="inline-flex items-center gap-1.5 rounded-full bg-toy-orange px-6 py-3 text-[11px] font-black uppercase tracking-[0.12em] text-white shadow-sm transition hover:bg-toy-orange-deep sm:gap-2 sm:px-7 sm:py-4 sm:text-xs"
            >
              <span className="whitespace-nowrap max-[320px]:hidden">View all reviews</span>
              <span className="whitespace-nowrap min-[321px]:hidden">All Reviews</span>
              <span aria-hidden="true">→</span>
            </Link>
          </ReviewsCarousel>
        </section>
      )}

      {/* ── Welcome to Octagonetoys ─────────────────────────────────────── */}
      <WelcomeSection />
    </div>
  );
}
