"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Loader from "@/components/ui/loader";
import ReactSelect from "@/components/ui/ReactSelect";
import { useGetCountriesQuery } from "@/services/common";
import { useUpdateProfileMutation } from "@/services/company";
import { SelectDataProps } from "@/types/common";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { useEffect } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";

interface FormInputs {
  first_name: string;
  last_name: string;
  email: string;
  phone_code: SelectDataProps;
  phone_number: string;
  organization_name: string;
  profile_picture: FileList;
}

const EditPage = () => {
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInputs>();
  const dispatch = useDispatch();
  const { data: session, status, update } = useSession();
  const { data: phoneCodeList } = useGetCountriesQuery();
  const [updateProfile, { isLoading, error }] = useUpdateProfileMutation();

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    try {
      const formdata = new FormData();
      const formData = data as Record<string, any>;
      for (const key in formData) {
        if (key === "phone_code") {
          formdata.append(key, formData[key]?.value);
        } else if (key === "profile_picture") {
          const file = formData[key]?.[0];
          if (file instanceof File) {
            formdata.append(key, file);
          }
        } else {
          if (formData[key] !== undefined && formData[key] !== null) {
            formdata.append(key, formData[key]);
          }
        }
      }
      const res = await updateProfile(formdata).unwrap();
      if (res?.success) {
        await update({
          ...session,
          user: {
            ...session?.user,
            first_name: res?.data?.first_name,
            last_name: res?.data?.last_name,
            organization_name: res?.data?.organization_name,
            phone_number: res?.data?.phone_number,
            profile_picture: res?.data?.profile_picture,
            country: res?.data?.country,
          },
        });
        toast.success("Profile update successfully");
      } else {
        const errorMessage =
          typeof res === "string" ? res : "Something went wrong!";
        throw new Error(errorMessage);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        toast.error(err.message || "Something went wrong!");
      } else {
        toast.error("Something went wrong!");
      }
    }
  };

  useEffect(() => {
    if (session?.user && phoneCodeList && phoneCodeList.length) {
      reset({
        organization_name: session?.user?.organization_name ?? undefined,
        first_name: session?.user?.first_name ?? undefined,
        last_name: session?.user?.last_name ?? undefined,
        email: session?.user?.email ?? undefined,
        phone_code: phoneCodeList?.find(
          (item) => Number(item.value) === Number(session?.user?.country?.id),
        ),
        phone_number: session?.user?.phone_number,
      });
    }
  }, [phoneCodeList?.length, session]);

  return (
    <>
      {status === "loading" && <Loader isFull={true} />}
      <div className="rounded-xl border border-white/8 bg-[#111a22] p-3 md:p-6">
        <h5 className="font-semibold mb-4 md:mb-6">Edit profile</h5>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="flex flex-wrap -m-3">
            <div className="w-full p-3">
              <Label>
                Organization Name<span className="text-destructive">*</span>
              </Label>
              <Input
                type="text"
                {...register("organization_name", {
                  required: "Organization Name is required",
                })}
              />
              {errors?.organization_name && (
                <div className="form-error">
                  {errors?.organization_name?.message}
                </div>
              )}
            </div>
            <div className="w-full sm:w-1/2 p-3">
              <Label>
                First Name<span className="text-destructive">*</span>
              </Label>
              <Input
                type="text"
                {...register("first_name", {
                  required: "First name is required",
                })}
              />
              {errors?.first_name && (
                <div className="form-error">{errors?.first_name?.message}</div>
              )}
            </div>
            <div className="w-full sm:w-1/2 p-3">
              <Label>
                Last Name<span className="text-destructive">*</span>
              </Label>
              <Input
                type="text"
                {...register("last_name", {
                  required: "Last name is required",
                })}
              />
              {errors?.last_name && (
                <div className="form-error">{errors?.last_name?.message}</div>
              )}
            </div>
            <div className="w-full sm:w-1/2 p-3">
              <Label>
                Email<span className="text-destructive">*</span>
              </Label>
              <Input
                readOnly
                type="email"
                {...register("email", {
                  required: "Email is required",
                })}
              />
              {errors?.email && (
                <div className="form-error">{errors?.email?.message}</div>
              )}
            </div>
            <div className="w-full sm:w-1/2 p-3">
              <Label>
                Phone Number<span className="text-destructive">*</span>
              </Label>
              <div className="flex flex-col lg:flex-row gap-3">
                <div className="shrink-0 w-full lg:w-44 xl:w-52">
                  <Controller
                    control={control}
                    name="phone_code"
                    rules={{ required: "Phone code is required" }}
                    render={({ field }) => (
                      <ReactSelect
                        {...field}
                        options={phoneCodeList}
                        placeholder="Phone Code"
                        instanceId="phone_code"
                        onChange={field.onChange}
                      />
                    )}
                  />
                  {errors.phone_code &&
                    typeof errors.phone_code.message === "string" && (
                      <div className="form-error">
                        {errors.phone_code.message}
                      </div>
                    )}
                </div>
                <div className="grow">
                  <Input
                    type="text"
                    {...register("phone_number", {
                      required: "Phone number is required",
                      pattern: {
                        value: /^[0-9]{6,15}$/,
                        message: "Enter valid phone number only",
                      },
                    })}
                  />
                  {errors?.phone_number && (
                    <div className="form-error">
                      {errors?.phone_number?.message}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="w-full p-3">
              <Label>
                Profile Picture
                {!session?.user?.profile_picture && (
                  <span className="text-destructive">*</span>
                )}
              </Label>
              <Input
                type="file"
                {...register("profile_picture", {
                  required: session?.user?.profile_picture
                    ? false
                    : "Profile Picture is required",
                  validate: {
                    isImage: (files) => {
                      const file = files?.[0];
                      if (!file) return true;
                      const allowedTypes = [
                        "image/jpeg",
                        "image/png",
                        "image/webp",
                        "image/svg+xml",
                      ];
                      return (
                        allowedTypes.includes(file.type) ||
                        "Only image files are allowed (jpeg, png, webp, svg)"
                      );
                    },
                    maxSize: (files) => {
                      const file = files?.[0];
                      if (!file) return true;
                      return (
                        file.size <= 1 * 1024 * 1024 ||
                        "Image size must be less than 1MB"
                      ); // 1MB
                    },
                  },
                })}
              />

              {errors?.profile_picture && (
                <div className="form-error">
                  {errors?.profile_picture?.message}
                </div>
              )}
            </div>
            {session?.user?.profile_picture && (
              <div className="w-full p-3">
                <Image
                  width={100}
                  height={100}
                  src={session?.user?.profile_picture}
                  alt={session?.user?.organization_name}
                />
              </div>
            )}
            <div className="w-full p-3">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Updating..." : "Update Profile"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
};

export default EditPage;
