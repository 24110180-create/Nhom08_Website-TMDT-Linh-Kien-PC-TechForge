"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock, MessageSquarePlus, Star } from "lucide-react";
import { toast } from "sonner";

export interface ReviewItemDTO {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  authorName: string;
  orderCode: string;
}

interface EligibleOrderDTO {
  id: string;
  orderCode: string;
  createdAt: string;
}

interface ProductReviewsProps {
  slug: string;
  initialRatingAvg: number;
  initialReviewCount: number;
  initialReviews: ReviewItemDTO[];
}

export function ProductReviews({
  slug,
  initialRatingAvg,
  initialReviewCount,
  initialReviews,
}: ProductReviewsProps) {
  const [ratingAvg, setRatingAvg] = useState(initialRatingAvg);
  const [reviewCount, setReviewCount] = useState(initialReviewCount);
  const [reviews, setReviews] = useState<ReviewItemDTO[]>(initialReviews);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [eligibleOrders, setEligibleOrders] = useState<EligibleOrderDTO[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [eligibilityLoaded, setEligibilityLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/products/${encodeURIComponent(slug)}/reviews`, {
      credentials: "include",
    })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as {
          success: boolean;
          data?: {
            ratingAvg: number;
            reviewCount: number;
            reviews: ReviewItemDTO[];
            eligibleOrders: EligibleOrderDTO[];
            isAuthenticated: boolean;
          };
        };
        if (active && json.success && json.data) {
          setRatingAvg(json.data.ratingAvg);
          setReviewCount(json.data.reviewCount);
          setReviews(json.data.reviews);
          setIsAuthenticated(json.data.isAuthenticated);
          setEligibleOrders(json.data.eligibleOrders);
          if (json.data.eligibleOrders[0]) {
            setSelectedOrderId(json.data.eligibleOrders[0].id);
          }
        }
      })
      .finally(() => {
        if (active) setEligibilityLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOrderId) return;
    if (comment.trim().length < 10) {
      toast.error("Vui lòng nhập nhận xét tối thiểu 10 ký tự.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(slug)}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          orderId: selectedOrderId,
          rating,
          comment: comment.trim(),
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: string;
        data?: {
          review: ReviewItemDTO;
          ratingAvg: number;
          reviewCount: number;
        };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error ?? "Không thể gửi đánh giá lúc này.");
        return;
      }

      setReviews((prev) => [json.data!.review, ...prev]);
      setRatingAvg(json.data.ratingAvg);
      setReviewCount(json.data.reviewCount);
      setEligibleOrders((prev) => {
        const next = prev.filter((o) => o.id !== selectedOrderId);
        setSelectedOrderId(next[0]?.id ?? "");
        return next;
      });
      setComment("");
      setRating(5);
      toast.success("Cảm ơn bạn đã gửi đánh giá Verified Purchase!");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  }

  // Phân bố 5 -> 1 sao
  const dist = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    const pct = reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0;
    return { star, count, pct };
  });

  const displayStar = hoverRating ?? rating;

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 id="reviews-heading" className="text-lg font-extrabold text-[#0F172A]">
            Đánh giá từ khách hàng đã mua (Verified Purchase)
          </h2>
          <p className="text-xs text-[#475569]">
            Chỉ những đơn hàng ở trạng thái <span className="font-mono font-semibold text-emerald-700">COMPLETED</span> mới được gửi đánh giá.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Chống đánh giá ảo
        </span>
      </div>

      {/* Overview */}
      <div className="mt-5 grid gap-6 md:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-100 bg-[#F8FAFC] p-5 md:col-span-4">
          <p className="font-mono text-4xl font-extrabold tabular-nums text-[#0F172A]">
            {ratingAvg.toFixed(1)}
            <span className="text-lg font-semibold text-slate-400"> / 5</span>
          </p>
          <div className="mt-2 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`h-4 w-4 ${
                  s <= Math.round(ratingAvg)
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-300"
                }`}
              />
            ))}
          </div>
          <p className="mt-1.5 text-xs text-[#475569]">
            <strong className="font-mono text-[#0F172A]">{reviewCount}</strong> lượt đánh giá xác thực
          </p>
        </div>

        <div className="flex flex-col justify-center space-y-2 md:col-span-8">
          {dist.map((row) => (
            <div key={row.star} className="flex items-center gap-3 text-xs">
              <span className="inline-flex w-10 shrink-0 items-center justify-end gap-0.5 font-mono font-bold text-[#0F172A]">
                {row.star}
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${row.pct}%` }}
                />
              </div>
              <span className="w-16 shrink-0 font-mono text-[11px] text-[#475569]">
                {row.count} ({row.pct}%)
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Form gửi đánh giá */}
      <div className="mt-6 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4">
        {!eligibilityLoaded ? (
          <div className="h-12 animate-pulse rounded-lg bg-slate-200/60" />
        ) : !isAuthenticated ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 text-xs text-[#475569]">
              <Lock className="h-4 w-4 text-slate-500" />
              Đăng nhập tài khoản đã mua sản phẩm này để gửi đánh giá Verified Purchase.
            </p>
            <Link
              href="/login"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-[#E11D48]"
            >
              Đăng nhập ngay
            </Link>
          </div>
        ) : eligibleOrders.length === 0 ? (
          <p className="inline-flex items-center gap-2 text-xs text-[#475569]">
            <CheckCircle2 className="h-4 w-4 text-slate-400" />
            Bạn chỉ có thể đánh giá khi có đơn hàng <strong>COMPLETED</strong> chứa sản phẩm này chưa được đánh giá.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A]">
                <MessageSquarePlus className="h-4 w-4 text-[#E11D48]" />
                Viết đánh giá của bạn
              </p>
              <select
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                aria-label="Chọn đơn hàng đã mua"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-[#0F172A]"
              >
                {eligibleOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    Đơn {o.orderCode}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(null)}
                  onClick={() => setRating(star)}
                  aria-label={`Chấm ${star} sao`}
                  className="p-0.5 transition-transform active:scale-90"
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= displayStar
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 font-mono text-xs font-bold text-[#0F172A]">
                {displayStar}/5 sao
              </span>
            </div>

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Chia sẻ trải nghiệm thực tế (tối thiểu 10 ký tự)..."
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-[#0F172A] focus:border-[#E11D48] focus:outline-none"
            />

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-xs font-bold text-white transition-all hover:bg-[#BE123C] disabled:opacity-50 active:scale-95"
            >
              {submitting ? "Đang gửi..." : "Gửi đánh giá xác thực"}
            </button>
          </form>
        )}
      </div>

      {/* List */}
      <div className="mt-6 space-y-3">
        {reviews.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#475569]">
            Chưa có đánh giá nào cho sản phẩm này.
          </p>
        ) : (
          reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-xl border border-slate-100 bg-white p-4 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-[#0F172A]">
                    {rev.authorName}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Đã mua hàng
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    #{rev.orderCode}
                  </span>
                </div>
                <time className="font-mono text-[11px] text-slate-400">
                  {new Date(rev.createdAt).toLocaleDateString("vi-VN")}
                </time>
              </div>
              <div className="mt-1.5 flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-3.5 w-3.5 ${
                      s <= rev.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">{rev.comment}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
