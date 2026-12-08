import Image from "next/image";
import Link from "next/link";

const STAR_PATH =
  "M12 3.4l2.6 5.3 5.9.86-4.27 4.16 1.01 5.87L12 16.82l-5.24 2.77 1.01-5.87L3.5 9.56l5.9-.86z";

export function ReviewStars({ rating = 0, className = "h-2.5 w-2.5 sm:h-3 sm:w-3" }) {
  const value = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return (
    <span
      className="flex items-center gap-0.5 text-amber-400"
      aria-label={`Rated ${value} out of 5`}
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d={STAR_PATH}
            fill={i < value ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

export default function ReviewCard({ review }) {
  const product = review?.product || {};
  const comment = String(review?.comment || "").trim();
  const href = product.slug ? `/product/${product.slug}` : "/shop";
  // Prefer the photo the customer uploaded with their review. Until review
  // photos are available, fall back to the product's cover image.
  const reviewPhoto = String(review?.imageUrl || "").trim();
  const image = reviewPhoto || product.image;
  const imageAlt = reviewPhoto
    ? `Photo from ${review?.authorName || "a customer"}'s review`
    : product.name || "Toy";

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-2 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md hover:shadow-amber-100/60 sm:p-3">
      <Link
        href={href}
        className="relative block aspect-square overflow-hidden rounded-xl bg-slate-50"
        aria-label={product.name ? `View ${product.name}` : "View product"}
      >
        {image ? (
          <Image
            src={image}
            alt={imageAlt}
            fill
            sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 16vw"
            className="object-cover"
          />
        ) : (
          <span className="grid h-full place-items-center text-2xl">🧸</span>
        )}
      </Link>

      <p className="mt-2 line-clamp-4 text-[10px] leading-snug text-slate-600 sm:text-xs sm:leading-relaxed">
        &ldquo;{comment}&rdquo;
      </p>

      <div className="mt-auto pt-2">
        <ReviewStars rating={review?.rating} />
        <p className="mt-1 truncate text-[10px] font-bold text-slate-900 sm:text-xs">
          {review?.authorName || "Customer"}
        </p>
        <Link
          href={href}
          className="mt-0.5 block truncate text-[9px] font-medium text-toy-purple transition hover:underline sm:text-[11px]"
        >
          {product.name || "Toy"}
        </Link>
      </div>
    </article>
  );
}
