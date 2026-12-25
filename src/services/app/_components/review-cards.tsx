"use client";
import Link from "next/link";
import { Star } from "lucide-react";
import type { ReviewView } from "@/lib/content";

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="shop-stars" role="img" aria-label={`별점 ${rating}점`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          fill={index < rating ? "currentColor" : "none"}
        />
      ))}
    </span>
  );
}

/** 홈의 대표 리뷰. 누르면 그 상품으로 간다. */
export function ReviewCards({ reviews }: { reviews: ReviewView[] }) {
  return (
    <ul className="shop-reviews" data-cards>
      {reviews.map((review) => (
        <li key={review.id}>
          <Link href={"/products/" + review.productId}>
            <ReviewText review={review} />
            <small>{review.productName}</small>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ReviewText({ review }: { review: ReviewView }) {
  return (
    <>
      <Stars rating={review.rating} />
      <p>{review.content}</p>
      {review.images.length > 0 && (
        <span className="shop-review-photos">
          {review.images.map((image) => (
            <img
              key={image.url}
              src={image.thumb ?? image.url}
              width={image.width}
              height={image.height}
              alt="손님이 올린 사진"
              loading="lazy"
            />
          ))}
        </span>
      )}
      <small>
        {[
          review.author,
          ...review.attributes.map(({ name, value }) => `${name} ${value}`),
          review.optionLabel,
        ].join(" · ")}
      </small>
    </>
  );
}
