"use client";

import { useEffect, useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { FaPen, FaStar } from "react-icons/fa";
import { toast } from "react-toastify";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSaveReviewMutation } from "@/services/invitation";
import { ReviewDetail } from "@/types/invitation";

interface ReviewFormCardProps {
  invite_id: string;
  reviewData: ReviewDetail | null | undefined;
}

interface FormInputs {
  rating: string;
  review: string;
}

const ReviewFormCard: React.FC<ReviewFormCardProps> = ({
  invite_id,
  reviewData,
}) => {
  const [isEditing, setIsEditing] = useState(!reviewData);
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInputs>({
    defaultValues: {
      rating: reviewData ? String(reviewData.rating) : "",
      review: reviewData?.review ?? "",
    },
  });
  const [saveReview, { isLoading }] = useSaveReviewMutation();

  useEffect(() => {
    if (reviewData) {
      reset({
        rating: String(reviewData.rating),
        review: reviewData.review,
      });
      setIsEditing(false);
    } else {
      reset({ rating: "", review: "" });
      setIsEditing(true);
    }
  }, [reviewData, reset]);

  const openEdit = () => {
    reset({
      rating: reviewData ? String(reviewData.rating) : "",
      review: reviewData?.review ?? "",
    });
    setIsEditing(true);
  };

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    try {
      const res = await saveReview({
        invite_id,
        rating: data.rating,
        review: data.review,
      }).unwrap();

      if (res?.success) {
        toast.success(res?.message || "Review saved");
        setIsEditing(false);
      } else {
        throw new Error(res?.message || "Something went wrong!");
      }
    } catch (err: unknown) {
      const error = err as { data?: { message?: string }; message?: string };
      toast.error(
        error?.data?.message || error?.message || "Something went wrong!",
      );
    }
  };

  if (reviewData && !isEditing) {
    return (
      <div className="rounded-xl border border-white/8 bg-[#111a22] p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h6 className="font-semibold text-slate-100">Your review</h6>
          <Button type="button" variant="link" onClick={openEdit}>
            <FaPen />
            Edit
          </Button>
        </div>
        <div className="mb-2">
          <Badge>
            <FaStar className="me-2" />
            {reviewData.rating}
          </Badge>
        </div>
        <p className="text-sm leading-6 whitespace-pre-wrap text-slate-300">
          {reviewData.review}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/8 bg-[#111a22] p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h6 className="font-semibold text-slate-100">
          {reviewData ? "Edit review" : "Your review"}
        </h6>
        {reviewData ? (
          <Button
            type="button"
            variant="link"
            onClick={() => setIsEditing(false)}
          >
            Cancel
          </Button>
        ) : null}
      </div>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-5">
          <div>
            <Controller
              control={control}
              name="rating"
              rules={{ required: "Rating is required" }}
              render={({ field }) => (
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <label key={star}>
                      <input
                        name={field.name}
                        type="checkbox"
                        className="sr-only"
                        onChange={() => field.onChange(String(star))}
                        value={String(star)}
                      />
                      <FaStar
                        className={`h-5 w-5 cursor-pointer transition ${
                          Number(field.value) >= star
                            ? "text-yellow-500"
                            : "text-slate-400"
                        }`}
                      />
                    </label>
                  ))}
                </div>
              )}
            />
            {errors.rating && (
              <div className="form-error">{errors.rating.message}</div>
            )}
          </div>
          <div>
            <Textarea
              rows={5}
              placeholder="Write your review here"
              {...register("review", {
                required: "Review is required",
              })}
              className="ring-3 ring-transparent focus:ring-primary"
            />
            {errors.review && (
              <div className="form-error">{errors.review.message}</div>
            )}
          </div>
          <div>
            <Button type="submit" disabled={isLoading}>
              {isLoading
                ? "Submitting..."
                : reviewData
                  ? "Update"
                  : "Submit"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ReviewFormCard;
