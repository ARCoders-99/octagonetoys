import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/components/storefront/ProductCard";
import ProductGallery from "@/components/storefront/ProductGallery";
import ProductActions from "@/components/storefront/ProductActions";
import RecentlyViewed from "@/components/storefront/RecentlyViewed";
import ReviewForm from "@/components/storefront/ReviewForm";
import StickyAddToCart from "@/components/storefront/StickyAddToCart";
import { getProductBySlug, getRelatedProducts } from "@/lib/server/data";
import { effectivePrice, formatDate, formatPrice, isSaleActive, salePercent, stockLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  try {
    const result = await getProductBySlug(slug);
    if (!result) return { title: "Product not found" };
    const product = result.product;
    const firstImage = product.images?.[0]?.url;
    return {
      title: product.metaTitle || product.name,
      description:
        product.metaDescription ||
        product.shortDescription ||
        `Buy ${product.name} at Octagonetoys with fast delivery across Pakistan.`,
      openGraph: firstImage ? { images: [{ url: firstImage }] } : undefined,
    };
  } catch {
    return { title: "Product" };
  }
}

function Stars({ rating = 0, size = "text-base" }) {
  const rounded = Math.round(Number(rating) || 0);
  return (
    <span className={`${size} tracking-tight text-toy-orange`} aria-hidden="true">
      {"★★★★★".slice(0, rounded)}
      <span className="text-slate-200">{"★★★★★".slice(rounded)}</span>
    </span>
  );
}

const TRUST_ITEMS = [
  { title: "Cash on Delivery", text: "All across Pakistan", emoji: "💵", bg: "bg-emerald-100" },
  { title: "3–5 Days Delivery", text: "Working days", emoji: "🚚", bg: "bg-blue-100" },
  { title: "Easy Return & Exchange", text: "If damaged or incorrect", emoji: "🔄", bg: "bg-fuchsia-100" },
  { title: "100,000+ Happy Parents", text: "Trusted across Pakistan", emoji: "❤️", bg: "bg-orange-100" },
];

const SHIPPING_AND_RETURNS = [
  {
    label: "Dispatch",
    text: "Orders are packed and dispatched within 1–2 working days.",
  },
  {
    label: "Delivery time",
    text: "2–4 working days in major cities and 4–7 working days elsewhere in Pakistan.",
  },
  {
    label: "Delivery charges",
    text: "Free on advance payment (bank transfer, JazzCash or Easypaisa). Cash on delivery adds a flat Rs 250.",
  },
  {
    label: "Returns & exchange",
    text: "Within 7 days of delivery. Items must be unused and in their original packaging.",
  },
  {
    label: "Refunds",
    text: "Processed within 5 working days after we inspect the returned item.",
  },
];

function BulletList({ items, className = "" }) {
  return (
    <ul className={`space-y-2 ${className}`}>
      {items.map((item, index) => (
        <li key={`${index}-${item.slice(0, 12)}`} className="flex gap-2.5">
          <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-white/70" aria-hidden="true" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Product descriptions are free text that mixes an intro paragraph with lines
 * like "- 150+ pieces". Render those dashed lines as a proper bullet list so
 * the content stays tidy on every screen size.
 */
function DescriptionContent({ text }) {
  const clean = String(text || "").trim();
  if (!clean) return <p>No description available.</p>;

  const blocks = [];
  let paragraph = [];
  let bullets = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push({ type: "p", text: paragraph.join(" ") });
    paragraph = [];
  };

  const flushBullets = () => {
    if (!bullets.length) return;
    blocks.push({ type: "ul", items: [...bullets] });
    bullets = [];
  };

  clean.split(/\r?\n/).forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushBullets();
      return;
    }
    if (/^[-•*]\s+/.test(line)) {
      flushParagraph();
      bullets.push(line.replace(/^[-•*]\s+/, ""));
    } else {
      flushBullets();
      paragraph.push(line);
    }
  });
  flushParagraph();
  flushBullets();

  return blocks.map((block, index) =>
    block.type === "ul" ? (
      <BulletList key={`list-${index}`} items={block.items} className="pt-0.5" />
    ) : (
      <p key={`para-${index}`}>{block.text}</p>
    )
  );
}

function DescriptionIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
      <path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V4a.5.5 0 0 1 .5-.5Z" strokeLinejoin="round" />
      <path d="M14 3.5V8h4.5M10 12h4M10 15.5h4" strokeLinecap="round" />
    </svg>
  );
}

function ShippingIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
      <path d="M3 6h11v9H3zM14 9h4l3 3v3h-7z" strokeLinejoin="round" />
      <circle cx="7" cy="17.5" r="1.6" />
      <circle cx="17.5" cy="17.5" r="1.6" />
    </svg>
  );
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;

  let result = null;
  try {
    result = await getProductBySlug(slug);
  } catch (error) {
    console.error("Product detail data error:", error.message);
  }

  if (!result) notFound();

  const { product, collections, reviews } = result;
  const related = await getRelatedProducts(product, 4).catch(() => []);

  const sale = isSaleActive(product);
  const percent = salePercent(product);
  const price = effectivePrice(product);
  const stock = stockLabel(product.stock, product.lowStockThreshold);
  const inStock = Number(product.stock) > 0;

  const ratingCount = product.ratingCount || 0;
  const ratingAverage = product.ratingAverage || 0;
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => review.rating === star).length,
  }));

  return (
    <div className="product-page mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href="/" className="hover:text-amber-600">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-amber-600">Shop</Link>
        {collections[0] && (
          <>
            <span>/</span>
            <Link href={`/collections/${collections[0].slug}`} className="hover:text-amber-600">
              {collections[0].name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="truncate text-ink-800">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:gap-12">
        <ProductGallery images={product.images || []} name={product.name} salePercent={percent} />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            {collections.map((collection) => (
              <Link
                key={collection._id}
                href={`/collections/${collection.slug}`}
                className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100"
              >
                {collection.name}
              </Link>
            ))}
            {product.isFeatured && (
              <span className="rounded-full bg-toy-yellow px-3 py-1 text-xs font-bold text-slate-900">
                Featured
              </span>
            )}
          </div>

          <h1 className="mt-3 text-[28px] font-semibold leading-tight tracking-tight text-ink-900 sm:text-[26px] sm:font-bold lg:text-4xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Stars rating={ratingAverage} size="text-[18px] font-medium sm:text-base sm:font-normal" />
            <span className="text-sm text-slate-500">
              {ratingCount > 0
                ? `${ratingAverage.toFixed(1)} · ${ratingCount} review${ratingCount === 1 ? "" : "s"}`
                : "No reviews yet"}
            </span>
            {product.sku && (
              <span className="text-xs font-semibold text-slate-400">SKU: {product.sku}</span>
            )}
          </div>

          {product.shortDescription && (
            <p className="mt-4 text-base leading-7 text-slate-600">{product.shortDescription}</p>
          )}

          <div className="mt-6 rounded-3xl border border-slate-200 bg-amber-50/50 p-5">
            <div className="flex flex-wrap items-end gap-3">
              <p className="text-[28px] font-extrabold text-ink-900 sm:text-3xl sm:font-black">{formatPrice(price)}</p>
              {sale && (
                <>
                  <p className="text-base font-semibold text-slate-400 line-through">
                    {formatPrice(product.price)}
                  </p>
                  <span className="rounded-full bg-toy-purple px-2.5 py-1 text-xs font-bold text-white sm:font-black">
                    Save {percent}%
                  </span>
                </>
              )}
            </div>

            <div className="mt-4 flex items-center gap-2 text-sm">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  inStock ? (stock.tone === "warning" ? "bg-amber-500" : "bg-emerald-500") : "bg-rose-500"
                }`}
              />
              <span
                className={`font-bold ${
                  inStock ? (stock.tone === "warning" ? "text-amber-700" : "text-emerald-700") : "text-rose-600"
                }`}
              >
                {stock.label}
              </span>
              {product.soldCount > 0 && (
                <span className="text-slate-400">· {product.soldCount} sold</span>
              )}
            </div>

            <div className="mt-5">
              <ProductActions
                product={{
                  productId: product._id,
                  _id: product._id,
                  slug: product.slug,
                  name: product.name,
                  price,
                  image: product.images?.[0]?.url || "",
                  stock: product.stock,
                }}
              />
            </div>

          </div>

          {product.tags?.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/shop?q=${encodeURIComponent(tag)}`}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 hover:border-toy-orange hover:text-amber-600"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Trust cards + product information accordions */}
      <section className="mt-10 space-y-3 sm:mt-12 sm:space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TRUST_ITEMS.map((item) => (
            <div key={item.title} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl ${item.bg}`} aria-hidden="true">
                {item.emoji}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-bold leading-tight text-slate-900 sm:text-sm">{item.title}</span>
                <span className="mt-0.5 block text-[11px] font-medium leading-tight text-slate-500 sm:text-xs">{item.text}</span>
              </span>
            </div>
          ))}
        </div>

        <details className="group overflow-hidden rounded-2xl border border-[#e6d9fb] bg-[#f4edff] transition-colors open:border-toy-purple open:bg-toy-purple">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4 sm:px-5 [&::-webkit-details-marker]:hidden">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-toy-purple shadow-sm group-open:bg-white/15 group-open:text-white">
              <DescriptionIcon />
            </span>
            <span className="text-base font-bold text-toy-purple group-open:text-white">Description</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="ml-auto h-5 w-5 shrink-0 text-toy-purple transition-transform duration-300 group-open:rotate-180 group-open:text-white" aria-hidden="true">
              <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="space-y-3 px-4 pb-5 text-sm font-medium leading-7 text-white/90 sm:px-5 sm:text-[15px]">
            <DescriptionContent text={product.description || product.shortDescription} />
          </div>
        </details>

        <details className="group overflow-hidden rounded-2xl border border-[#e6d9fb] bg-[#f4edff] transition-colors open:border-toy-purple open:bg-toy-purple">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4 sm:px-5 [&::-webkit-details-marker]:hidden">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-toy-purple shadow-sm group-open:bg-white/15 group-open:text-white">
              <ShippingIcon />
            </span>
            <span className="text-base font-bold text-toy-purple group-open:text-white">Shipping &amp; Returns</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="ml-auto h-5 w-5 shrink-0 text-toy-purple transition-transform duration-300 group-open:rotate-180 group-open:text-white" aria-hidden="true">
              <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="px-4 pb-5 sm:px-5">
            <ul className="space-y-2.5 text-sm font-medium leading-6 text-white/90 sm:text-[15px]">
              {SHIPPING_AND_RETURNS.map((item) => (
                <li key={item.label} className="flex gap-2.5">
                  <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-white/70" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="font-bold text-white">{item.label}:</span> {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      </section>

      {related.length > 0 && (
        <section className="mt-14">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-2xl font-black text-ink-900">You may also like</h2>
            <Link href="/shop" className="text-sm font-bold text-amber-600 hover:text-amber-700">
              Shop all →
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      <RecentlyViewed product={product} currentSlug={product.slug} />

      <section id="reviews" className="mt-14 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="text-2xl font-black text-ink-900">Customer reviews</h2>

          <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-4">
              <div className="text-center">
                <p className="text-4xl font-black text-ink-900">
                  {ratingCount > 0 ? ratingAverage.toFixed(1) : "—"}
                </p>
                <Stars rating={ratingAverage} />
                <p className="mt-1 text-xs text-slate-500">
                  {ratingCount} review{ratingCount === 1 ? "" : "s"}
                </p>
              </div>

              <div className="flex-1 space-y-1.5">
                {distribution.map((row) => {
                  const width = ratingCount > 0 ? Math.round((row.count / ratingCount) * 100) : 0;
                  return (
                    <div key={row.star} className="flex items-center gap-2 text-xs">
                      <span className="w-8 font-semibold text-slate-500">{row.star}★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-toy-orange" style={{ width: `${width}%` }} />
                      </div>
                      <span className="w-6 text-right text-slate-400">{row.count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No approved reviews yet. Be the first to share your experience.
                </p>
              ) : (
                reviews.map((review) => (
                  <article key={review._id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-black text-ink-900">{review.authorName}</p>
                      <span className="text-xs text-slate-400">{formatDate(review.createdAt)}</span>
                    </div>
                    <Stars rating={review.rating} size="text-sm" />
                    {review.title && (
                      <p className="mt-1 text-sm font-bold text-ink-800">{review.title}</p>
                    )}
                    {review.comment && (
                      <p className="mt-1 text-sm leading-6 text-slate-600">{review.comment}</p>
                    )}
                    {review.imageUrl ? (
                      <a
                        href={review.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 block w-fit"
                        aria-label={`Open review photo by ${review.authorName}`}
                      >
                        <div className="relative h-24 w-24 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 sm:h-28 sm:w-28">
                          <Image
                            src={review.imageUrl}
                            alt={`Review photo by ${review.authorName}`}
                            fill
                            sizes="112px"
                            className="object-cover"
                          />
                        </div>
                      </a>
                    ) : null}
                  </article>
                ))
              )}
            </div>
          </div>
        </div>

        <ReviewForm productId={product._id} />
      </section>

      <StickyAddToCart
        product={{
          _id: product._id,
          slug: product.slug,
          name: product.name,
          price,
          image: product.images?.[0]?.url || "",
          stock: product.stock,
        }}
      />
    </div>
  );
}
