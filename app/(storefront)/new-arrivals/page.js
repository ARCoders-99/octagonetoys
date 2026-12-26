import ShopCatalog from "@/components/storefront/ShopCatalog";
import { ARRIVED_TODAY_COLLECTION_SLUG } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Check what arrived today",
  description:
    "Freshly arrived toys at Octagonetoys. Browse the newest additions to our shelves.",
};

export default function NewArrivalsPage({ searchParams }) {
  return (
    <ShopCatalog
      searchParams={searchParams}
      basePath="/new-arrivals"
      lockedCollection={ARRIVED_TODAY_COLLECTION_SLUG}
      eyebrow="New arrivals"
      subtitle="Little Luxuries That Make Every Day Better"
      title={
        <>
          Check What <span className="text-[#ff3f7f]">Arrived</span> Today
        </>
      }
    />
  );
}
