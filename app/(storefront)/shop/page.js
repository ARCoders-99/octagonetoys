import ShopCatalog from "@/components/storefront/ShopCatalog";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shop all toys",
  description:
    "Browse every toy in the Octagonetoys store. Filter by collection, price, availability and rating.",
};

export default function ShopPage({ searchParams }) {
  return <ShopCatalog searchParams={searchParams} />;
}
