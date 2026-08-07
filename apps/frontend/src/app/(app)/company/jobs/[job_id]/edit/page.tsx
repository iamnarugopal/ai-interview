"use client";
import React, { useEffect } from "react";
import {
  SubmitHandler,
  useForm,
  Controller,
  FormProvider,
} from "react-hook-form";
import { handleFormDirty } from "@/store/reducers/common";
import { AppDispatch } from "@/store/store";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  EmploymentTypeList,
  WorkModeList,
} from "@/utils/constant";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import Image from "next/image";
import { useGetThemesQuery } from "@/services/theme";
import {
  useGetJobByIdQuery,
  useUpdateJobMutation,
} from "@/services/job";
import { JobFormInputs, JobProps, UploadJobPayload } from "@/types/job";
import Editor from "@/components/editor";
import DOMPurify from "dompurify";

const EditJobPage = ({ params }: { params: Promise<{ job_id: string }> }) => {
  const methods = useForm<JobFormInputs>({
    defaultValues: {
      theme_id: "0",
    },
  });
  const {
    control,
    register,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = methods;

  const resolvedParams = React.use(params);
  const dispatch = useDispatch<AppDispatch>();
  const { data: themelist } = useGetThemesQuery();
  const { data: jobData } = useGetJobByIdQuery(resolvedParams?.job_id, {
    refetchOnMountOrArgChange: true,
  });
  const [updateJob, { isLoading: isUpdateJobLoading }] = useUpdateJobMutation();

  const onJobSubmit: SubmitHandler<JobFormInputs> = async (data) => {
    try {
      const sanitizedDescription = DOMPurify.sanitize(data.description, {
        ALLOWED_TAGS: [
          "p",
          "br",
          "strong",
          "b",
          "em",
          "i",
          "u",
          "ul",
          "ol",
          "li",
          "blockquote",
          "pre",
          "code",
          "h1",
          "h2",
          "h3",
          "a",
        ],
        ALLOWED_ATTR: ["href", "target", "rel"],
      });

      const body: UploadJobPayload = {
        ...data,
        description: sanitizedDescription,
        theme_id: data.theme_id !== "0" ? Number(data.theme_id) : null,
      };

      const res = await updateJob({
        id: String(jobData?.data?.id),
        data: body,
      }).unwrap();

      if (res.success) {
        toast.success(res.message);
      } else {
        throw new Error(res.message);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message);
    }
  };

  const handleBeforeUnload = (event: BeforeUnloadEvent) => {
    event.preventDefault();
  };

  const handlePopState = () => {
    const message = "You have unsaved changes. Do you want to leave this page?";
    const userConfirmed = window.confirm(message);
    if (!userConfirmed) {
      setTimeout(() => {
        history.pushState(null, "", window.location.href);
      }, 0);
    }
  };

  useEffect(() => {
    dispatch(handleFormDirty(isDirty));
    // Add event listeners

    if (isDirty) {
      window.addEventListener("beforeunload", handleBeforeUnload);
      window.addEventListener("popstate", handlePopState);
    } else {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    }
    // Cleanup the event listeners on component unmount
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [isDirty]);

  const setJobDataOnFetch = async (job: JobProps) => {
    const resetObj = {
      title: job?.title,
      description: job?.description,
      theme_id: job?.theme_id === null ? "0" : String(job?.theme_id),
      employment_type: job?.employment_type,
      work_mode: job?.work_mode,
      experience_min: Number(job?.experience_min),
      experience_max: Number(job?.experience_max),
      location: job?.location ?? "",
      openings: Number(job?.openings),
    };
    reset(resetObj);
  };

  useEffect(() => {
    if (jobData?.data) {
      setJobDataOnFetch(jobData?.data);
    }
  }, [jobData]);

  return (
    <>
      <section className="flex flex-1 flex-col py-5 lg:py-6">
        <div className="container">
          <div className="flex gap-2 justify-between flex-col sm:flex-row mb-4">
            <div className="flex flex-wrap gap-2">
              <h5 className="">Create New Job</h5>
            </div>
            <div className="shrink">
              <Button size="sm" asChild>
                <Link href={`/company/jobs/${resolvedParams?.job_id}/invites`}>
                  Manage Candidates
                </Link>
              </Button>
            </div>{" "}
          </div>
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(onJobSubmit)}>
              <div className="mt-5 rounded-xl border border-white/8 bg-[#111a22] p-5">
                <h5 className="uppercase text-lg mb-4 tracking-wider font-semibold text-slate-500">
                  Job Info
                </h5>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  <div className="sm:col-span-1 lg:col-span-2 xl:col-span-2">
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Job Title <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      placeholder="(Write the job title here)"
                      className={``}
                      {...register("title", {
                        required: "Job title is required",
                      })}
                    />
                    {errors?.title && (
                      <div className="form-error">{errors?.title?.message}</div>
                    )}
                  </div>
                  <div className="">
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Employment Type{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Controller
                      control={control}
                      name="employment_type"
                      rules={{ required: "This field is required" }}
                      render={({ field }) => (
                        <Select
                          key={field.value}
                          onValueChange={field.onChange}
                          value={String(field.value) ?? "0"}
                        >
                          <SelectTrigger className="">
                            <SelectValue placeholder="Select Retakes" />
                          </SelectTrigger>
                          <SelectContent align="end">
                            <SelectGroup>
                              {EmploymentTypeList?.map((item, index) => (
                                <SelectItem
                                  key={index}
                                  value={String(item?.value)}
                                >
                                  {item?.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors?.employment_type && (
                      <div className="form-error">
                        {errors?.employment_type?.message}
                      </div>
                    )}
                  </div>
                  <div className="">
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Work Mode <span className="text-destructive">*</span>
                    </Label>
                    <Controller
                      control={control}
                      name="work_mode"
                      rules={{ required: "This field is required" }}
                      render={({ field }) => (
                        <Select
                          key={field.value}
                          onValueChange={field.onChange}
                          value={String(field.value) ?? "0"}
                        >
                          <SelectTrigger className="">
                            <SelectValue placeholder="Select Retakes" />
                          </SelectTrigger>
                          <SelectContent align="end">
                            <SelectGroup>
                              {WorkModeList?.map((item, index) => (
                                <SelectItem
                                  key={index}
                                  value={String(item?.value)}
                                >
                                  {item?.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors?.work_mode && (
                      <div className="form-error">
                        {errors?.work_mode?.message}
                      </div>
                    )}
                  </div>
                  <div className="">
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Location
                    </Label>
                    <Input
                      placeholder="Enter Location"
                      className={``}
                      {...register("location")}
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-2 xl:col-span-2">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="uppercase text-slate-400 text-xs font-semibold">
                          Openings <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          type="number"
                          placeholder="e.g. 2"
                          {...register("openings", {
                            required: "Openings is required",
                          })}
                        />
                        {errors?.openings && (
                          <div className="form-error">
                            {errors?.openings?.message}
                          </div>
                        )}
                      </div>
                      <div>
                        <Label className="uppercase text-slate-400 text-xs font-semibold">
                          Exp. Min
                        </Label>
                        <Input
                          type="number"
                          placeholder="Min"
                          {...register("experience_min")}
                        />
                      </div>
                      <div>
                        <Label className="uppercase text-slate-400 text-xs font-semibold">
                          Exp. Max
                        </Label>
                        <Input
                          type="number"
                          placeholder="Max"
                          {...register("experience_max")}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="">
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Branding Color And Logo
                    </Label>

                    <Controller
                      control={control}
                      name="theme_id"
                      rules={{ required: "This field is required" }}
                      render={({ field }) => (
                        <Select
                          key={field.value}
                          onValueChange={field.onChange}
                          value={String(field.value) ?? "0"}
                        >
                          <SelectTrigger className="">
                            <SelectValue placeholder="Select Theme" />
                          </SelectTrigger>
                          <SelectContent align="end">
                            <SelectGroup>
                              <SelectItem value="0">No Theme</SelectItem>
                              {themelist?.data?.map((item, index) => (
                                <SelectItem
                                  key={index}
                                  value={String(item?.id)}
                                >
                                  <span className="flex gap-2">
                                    <span className="grow">{item?.title}</span>
                                    {item?.logo && (
                                      <span className="shrink-0">
                                        <Image
                                          src={item?.logo}
                                          width={20}
                                          height={20}
                                          alt={item?.title}
                                        />
                                      </span>
                                    )}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectGroup>
                            <SelectSeparator />
                            <SelectGroup className="">
                              <Link
                                href="/company/settings/theme"
                                className="flex w-full items-center justify-start rounded-xs px-2 py-1.5 text-sm text-primary hover:bg-white/5"
                              >
                                Create a new theme
                              </Link>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors?.theme_id && (
                      <div className="form-error m-0 font-medium! text-xs!">
                        {errors?.theme_id?.message}
                      </div>
                    )}
                  </div>
                  <div className="col-span-full">
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Description
                    </Label>
                    <div>
                      <Controller
                        control={control}
                        name="description"
                        render={({ field }) => (
                          <Editor
                            onChange={field.onChange}
                            value={field.value}
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex justify-center">
                <div>
                  <Button
                    type="submit"
                    className="px-10 md:px-20 md:py-3 md:h-auto uppercase text-base"
                    size={"lg"}
                    disabled={isUpdateJobLoading}
                  >
                    {isUpdateJobLoading ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>
            </form>
          </FormProvider>
        </div>
      </section>
    </>
  );
};

export default EditJobPage;
