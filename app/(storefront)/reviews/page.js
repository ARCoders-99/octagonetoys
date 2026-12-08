import Link from "next/link";
import ReviewCard, { ReviewStars } from "@/components/storefront/ReviewCard";
import { getApprovedReviews } from "@/lib/server/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Customer reviews",
  description:
    "Read real reviews from Octagonetoys customers across Pakistan. Honest words about our toys, delivery and service.",
};

export default async function ReviewsPage() {
  let reviews = [];

  try {
    reviews = await getApprovedReviews(60);
  } catch (error) {
    console.error("Reviews page data error:", error.message);
  }

  const average =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + (Number(review.rating) || 0), 0) / reviews.length
      : null;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#ffd0e2] bg-[#ffe4ef] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#ff3f7f]">
          Customer reviews
        </span>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-ink-900 sm:text-4xl">
          What Parents Are <span className="text-[#ff3f7f]">Saying</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
          Every review below was written by a real Octagonetoys customer about a toy they bought
          from us.
        </p>

        {average !== null && (
          <div className="mt-5 inline-flex items-center gap-3 rounded-full border border-amber-200 bg-amber-50 px-4 py-2">
            <ReviewStars rating={average} className="h-3.5 w-3.5" />
            <span className="text-sm font-black text-slate-900">{average.toFixed(1)} / 5</span>
            <span className="text-xs font-medium text-slate-500">
              {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
            </span>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="mt-10 rounded-[2rem] border border-dashed border-amber-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-amber-100 text-4xl">
            ⭐
          </div>
          <h2 className="mt-4 text-xl font-black text-ink-900">No reviews yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Be the first to share your experience with a toy you bought from us.
          </p>
          <Link
            href="/shop"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-toy-orange px-6 py-3 text-xs font-black uppercase tracking-wide text-white shadow-md shadow-amber-200 transition hover:bg-amber-600"
          >
            Shop all toys
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {reviews.map((review) => (
            <ReviewCard key={review._id} review={review} />
          ))}
        </div>
      )}
    </div>
  );
}
