import { Star } from 'lucide-react';
import { CUSTOMER_REVIEWS } from '../data/menuData';

export function ReviewsSection() {
  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="py-14 bg-white border-t border-[#0B192C]/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-semibold text-[#E85D04]">
              வாடிக்கையாளர் கருத்துகள் · Tiruvottiyur Regulars
            </p>
            <h2
              id="reviews-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-[#0B192C] mt-1"
            >
              Loved Across North Chennai
            </h2>
          </div>
          <p className="text-sm text-[#0B192C]/70">
            4.9 / 5 average rating from local Tiruvottiyur, Kaladipet &amp;
            Wimco Nagar orders
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CUSTOMER_REVIEWS.map((review) => (
            <article
              key={review.id}
              className="bg-[#FAF8F5] rounded-2xl p-6 border border-[#0B192C]/10 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div
                  className="flex items-center gap-1 text-[#F4A226]"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="w-4 h-4 fill-current"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="text-sm text-[#0B192C]/85 leading-relaxed">
                  &ldquo;{review.comment}&rdquo;
                </p>
              </div>

              <div className="pt-3 border-t border-[#0B192C]/10">
                <p className="text-sm font-bold text-[#0B192C]">
                  {review.customerName}
                </p>
                <p className="text-xs text-[#0B192C]/65 mt-0.5">
                  {review.neighborhood} · Ordered {review.orderedDish}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
