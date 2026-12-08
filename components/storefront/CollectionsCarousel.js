import Image from "next/image";
import Link from "next/link";

// Collections are surfaced as a static grid at every breakpoint: two per row on
// phones and tablets, three per row on desktop. There is no scrolling carousel,
// so no arrows or dots are rendered.
const MAX_COLLECTIONS = 12;

export default function CollectionsCarousel({ collections = [] }) {
  const items = collections.slice(0, MAX_COLLECTIONS);

  return (
    <div className="mt-8">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {items.map((collection) => (
          <Link
            key={collection._id}
            href={`/collections/${collection.slug}`}
            className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100 sm:rounded-3xl"
          >
            {collection.image ? (
              <Image
                src={collection.image}
                alt={collection.name}
                fill
                sizes="(max-width: 1023px) 50vw, 33vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="absolute inset-0 bg-[#ede9fe]" />
            )}
            <div className="absolute inset-0 bg-slate-950/55" />

            <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 p-3 sm:gap-3 sm:p-6">
              <div>
                <p className="text-[8px] font-black uppercase tracking-[0.14em] text-toy-yellow sm:text-[10px] sm:tracking-[0.2em]">
                  {collection.productCount} {collection.productCount === 1 ? "toy" : "toys"}
                </p>
                <h3 className="mt-0.5 text-[13px] font-black uppercase leading-tight tracking-tight text-white sm:mt-1 sm:text-2xl font-sans">
                  {collection.name}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[8px] font-black uppercase tracking-[0.08em] text-amber-600 transition group-hover:bg-toy-orange group-hover:text-white sm:gap-2 sm:px-5 sm:py-2.5 sm:text-[10px] sm:tracking-[0.12em]">
                Shop now
                <span aria-hidden="true">→</span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
