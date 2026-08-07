import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSaveReviewMutation } from "@/services/invitation";
import { ReviewDetail } from "@/types/invitation";
import React, { useEffect, useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { FaStar } from "react-icons/fa";
import { toast } from "react-toastify";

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
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInputs>();
  const [saveReview, { isLoading, error }] = useSaveReviewMutation();

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    try {
      const res = await saveReview({
        invite_id,
        rating: data?.rating,
        review: data?.review,
      }).unwrap();
      if (res?.success) {
        toast.success(res?.message);
      } else {
        const errorMessage = res?.message || "Something went wrong!";
        throw new Error(errorMessage);
      }
    } catch (err: unknown) {
      console.log(err);
      const error = err as { data?: { message?: string } };
      const errorMessage = error?.data?.message || "Something went wrong!";
      toast.error(errorMessage);
    }
  };

  useEffect(() => {
    if (reviewData)
      reset({
        rating: String(reviewData?.rating),
        review: reviewData?.review,
      });
  }, [reviewData]);

  return (
    <div className="rounded-xl border border-white/8 bg-[#111a22] p-4">
      <h6 className="font-semibold mb-4">Your review</h6>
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
                        className={`w-5 h-5 cursor-pointer transition ${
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
            {errors?.rating && (
              <div className="form-error">{errors?.rating?.message}</div>
            )}
          </div>
          <div>
            <Textarea
              rows={5}
              placeholder="Write your review here"
              {...register("review", {
                required: "Review is required",
              })}
              className="ring ring-transparent focus:ring-primary"
            />
            {errors?.review && (
              <div className="form-error">{errors?.review?.message}</div>
            )}
          </div>
          <div>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Submitting..." : "Submit"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ReviewFormCard;
