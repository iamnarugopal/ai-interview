"use client";

import { useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { FaInfoCircle } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ReactSelect from "@/components/ui/ReactSelect";
import Tooltip from "@/components/ui/tooltip";
import { useGetCountriesQuery } from "@/services/common";
import { useLazyLookupCandidateByEmailQuery } from "@/services/invitation";
import { SelectDataProps } from "@/types/common";

export interface InviteCandidateFormValues {
  job?: SelectDataProps;
  email: string;
  first_name: string;
  last_name: string;
  phone_code: SelectDataProps;
  phone_number: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emptyValues: InviteCandidateFormValues = {
  job: { value: "", label: "" },
  email: "",
  first_name: "",
  last_name: "",
  phone_code: { value: "", label: "" },
  phone_number: "",
};

interface InviteCandidateFormProps {
  showJobSelect?: boolean;
  jobOptions?: SelectDataProps[];
  isSubmitting?: boolean;
  submitLabel?: string;
  layout?: "grid" | "stack";
  onCancel?: () => void;
  onSubmit: (data: InviteCandidateFormValues) => Promise<void> | void;
}

const InviteCandidateForm = ({
  showJobSelect = false,
  jobOptions = [],
  isSubmitting = false,
  submitLabel = "Invite candidate",
  layout = "stack",
  onCancel,
  onSubmit,
}: InviteCandidateFormProps) => {
  const { data: phoneCodeList } = useGetCountriesQuery();
  const [lookupCandidate, { isFetching: isLookingUp }] =
    useLazyLookupCandidateByEmailQuery();

  const [isExistingCandidate, setIsExistingCandidate] = useState(false);
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);
  const [lastLookedUpEmail, setLastLookedUpEmail] = useState("");

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    clearErrors,
    formState: { errors },
  } = useForm<InviteCandidateFormValues>({
    defaultValues: emptyValues,
  });

  const findPhoneCodeOption = (phoneCode?: number | null) => {
    if (!phoneCode || !phoneCodeList?.length) {
      return { value: "", label: "" };
    }
    return (
      phoneCodeList.find(
        (item) => String(item.value) === String(phoneCode),
      ) || { value: phoneCode, label: String(phoneCode) }
    );
  };

  const clearProfileFields = () => {
    setValue("first_name", "");
    setValue("last_name", "");
    setValue("phone_code", { value: "", label: "" });
    setValue("phone_number", "");
    setIsExistingCandidate(false);
  };

  const handleEmailLookup = async (rawEmail?: string) => {
    const email = (rawEmail ?? getValues("email")).trim().toLowerCase();

    if (!email) {
      clearProfileFields();
      setLookupMessage(null);
      setLastLookedUpEmail("");
      return;
    }

    if (!EMAIL_REGEX.test(email)) {
      return;
    }

    if (email === lastLookedUpEmail && !isLookingUp) {
      return;
    }

    try {
      const res = await lookupCandidate(email).unwrap();
      setLastLookedUpEmail(email);

      if (res?.data?.exists && res.data.candidate) {
        const candidate = res.data.candidate;
        setValue("first_name", candidate.first_name || "");
        setValue("last_name", candidate.last_name || "");
        setValue("phone_number", candidate.phone_number || "");
        setValue("phone_code", findPhoneCodeOption(candidate.phone_code));
        clearErrors(["first_name", "last_name", "phone_code", "phone_number"]);
        setIsExistingCandidate(true);
        setLookupMessage("Linked to an existing candidate account.");
      } else {
        if (isExistingCandidate) {
          clearProfileFields();
        } else {
          setIsExistingCandidate(false);
        }
        setLookupMessage(
          "Candidate account not created yet. Name and phone can change when they create an account with this email.",
        );
      }
    } catch {
      setIsExistingCandidate(false);
      setLookupMessage(null);
    }
  };

  const submitHandler: SubmitHandler<InviteCandidateFormValues> = async (
    data,
  ) => {
    await onSubmit({
      ...data,
      email: data.email.trim().toLowerCase(),
    });
  };

  const isGrid = layout === "grid";

  const fieldClass = "flex flex-col";

  return (
    <form onSubmit={handleSubmit(submitHandler)}>
      <div
        className={
          isGrid
            ? "grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
            : "space-y-4"
        }
      >
        {showJobSelect && (
          <div
            className={
              isGrid
                ? `${fieldClass} sm:col-span-2 lg:col-span-3 xl:col-span-6`
                : fieldClass
            }
          >
            <Label>
              Job <span className="text-destructive">*</span>
            </Label>
            <Controller
              control={control}
              name="job"
              rules={{ required: "Job is required" }}
              render={({ field }) => (
                <ReactSelect
                  {...field}
                  options={jobOptions}
                  placeholder="Select job"
                  instanceId="invite_job"
                />
              )}
            />
            {errors.job && typeof errors.job.message === "string" && (
              <div className="form-error">{errors.job.message}</div>
            )}
            {jobOptions.length === 0 && (
              <p className="mt-1 text-xs text-slate-500">
                No active jobs found. Create a job first.
              </p>
            )}
          </div>
        )}

        <div
          className={
            isGrid
              ? `${fieldClass} sm:col-span-2 lg:col-span-2 xl:col-span-2`
              : fieldClass
          }
        >
          <Label className="flex items-center gap-1.5">
            Email <span className="text-destructive">*</span>
            {lookupMessage && (
              <Tooltip title={lookupMessage}>
                <button
                  type="button"
                  className="inline-flex text-slate-400 transition-colors hover:text-slate-200"
                  aria-label="Email lookup info"
                >
                  <FaInfoCircle className="size-3.5" />
                </button>
              </Tooltip>
            )}
          </Label>
          <Input
            type="email"
            {...register("email", {
              required: "Email is required",
              pattern: {
                value: EMAIL_REGEX,
                message: "Enter a valid email",
              },
              onBlur: (e) => {
                void handleEmailLookup(e.target.value);
              },
              onChange: () => {
                if (lastLookedUpEmail) {
                  setLastLookedUpEmail("");
                  setLookupMessage(null);
                  if (isExistingCandidate) {
                    clearProfileFields();
                  }
                }
              },
            })}
          />
          {errors?.email && (
            <div className="form-error">{errors.email.message}</div>
          )}
        </div>

        <div className={fieldClass}>
          <Label>
            First Name <span className="text-destructive">*</span>
          </Label>
          <Input
            type="text"
            disabled={isExistingCandidate}
            {...register("first_name", {
              required: "First name is required",
            })}
          />
          {errors?.first_name && (
            <div className="form-error">{errors.first_name.message}</div>
          )}
        </div>

        <div className={fieldClass}>
          <Label>
            Last Name <span className="text-destructive">*</span>
          </Label>
          <Input
            type="text"
            disabled={isExistingCandidate}
            {...register("last_name", {
              required: "Last name is required",
            })}
          />
          {errors?.last_name && (
            <div className="form-error">{errors.last_name.message}</div>
          )}
        </div>

        <div className={fieldClass}>
          <Label>
            Phone Code <span className="text-destructive">*</span>
          </Label>
          <Controller
            control={control}
            name="phone_code"
            rules={{ required: "Phone code is required" }}
            render={({ field }) => (
              <ReactSelect
                {...field}
                options={phoneCodeList}
                placeholder="Code"
                instanceId="invite_form_phone_code"
                isDisabled={isExistingCandidate}
              />
            )}
          />
          {errors.phone_code &&
            typeof errors.phone_code.message === "string" && (
              <div className="form-error">{errors.phone_code.message}</div>
            )}
        </div>

        <div className={fieldClass}>
          <Label>
            Phone <span className="text-destructive">*</span>
          </Label>
          <Input
            type="text"
            disabled={isExistingCandidate}
            {...register("phone_number", {
              required: "Phone number is required",
              pattern: {
                value: /^[0-9]{6,15}$/,
                message: "Enter valid phone number only",
              },
            })}
          />
          {errors?.phone_number && (
            <div className="form-error">{errors.phone_number.message}</div>
          )}
        </div>

        {(isLookingUp || lookupMessage) && (
          <div
            className={
              isGrid ? "sm:col-span-2 lg:col-span-3 xl:col-span-6" : ""
            }
          >
            {isLookingUp ? (
              <p className="text-xs text-slate-500">Checking email...</p>
            ) : (
              <p
                className={`text-xs ${
                  isExistingCandidate ? "text-emerald-400/90" : "text-slate-500"
                }`}
              >
                {lookupMessage}
              </p>
            )}
          </div>
        )}

        <div
          className={
            isGrid
              ? "flex gap-3 sm:col-span-2 lg:col-span-3 xl:col-span-6"
              : "flex gap-3 pt-1"
          }
        >
          <Button type="submit" disabled={isSubmitting || isLookingUp}>
            {isSubmitting ? "Inviting..." : submitLabel}
          </Button>
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Close
            </Button>
          )}
        </div>
      </div>
    </form>
  );
};

export default InviteCandidateForm;
