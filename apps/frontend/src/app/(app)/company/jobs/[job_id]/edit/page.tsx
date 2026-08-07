"use client";
import React, { useEffect, useState } from "react";
import {
  SubmitHandler,
  useForm,
  useFieldArray,
  Controller,
  FormProvider,
} from "react-hook-form";
import { handleFormDirty } from "@/store/reducers/common";
import { AppDispatch } from "@/store/store";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  closestCenter,
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  CandidateMaxAnswerLengthPerQuestion,
  CandidateThinkingTime,
  EmploymentTypeList,
  QuestionRetakes,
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
import { FaTag } from "react-icons/fa6";
import { IoMdClose } from "react-icons/io";
import { FaPlus, FaPlusCircle } from "react-icons/fa";
import VideoRecordBox from "@/components/templates/frontend/job/edit/VideoRecordBox";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import Question from "@/components/templates/frontend/job/edit/Question";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Image from "next/image";
import NavigationButton from "@/components/elements/NavigationButton";
import { useGetThemesQuery } from "@/services/theme";
import {
  useDeleteJobQuestionMutation,
  useGetJobByIdQuery,
  useUpdateJobMutation,
} from "@/services/job";
import { ThemeProps } from "@/types/theme";
import { VideoProps } from "@/types/video";
import { JobFormInputs, JobProps, UploadJobPayload } from "@/types/job";
import Editor from "@/components/editor";
import DOMPurify from "dompurify";

const EditJobPage = ({ params }: { params: Promise<{ job_id: string }> }) => {
  const methods = useForm<JobFormInputs>({
    defaultValues: {
      candidate_thinking_time: "15",
      candidate_max_ans_time: "120",
      theme_id: "0",
      question_retakes: "0",
    },
  });
  const {
    control,
    register,
    reset,
    handleSubmit,
    getValues,
    formState: { errors, isDirty },
  } = methods;

  const resolvedParams = React.use(params);
  const dispatch = useDispatch<AppDispatch>();
  const { data: themelist, isLoading: themeListLoading } = useGetThemesQuery();
  const {
    data: jobData,
    refetch,
    isLoading: isJobDataLoading,
  } = useGetJobByIdQuery(resolvedParams?.job_id, {
    refetchOnMountOrArgChange: true,
  });
  const [updateJob, { isLoading: isUpdateJobLoading }] = useUpdateJobMutation();
  const [deleteJobQuestion, { isLoading: isDeleteQuestionLoading }] =
    useDeleteJobQuestionMutation();

  const { fields, append, remove } = useFieldArray({
    control,
    name: "tags",
  });
  const [jobVideos, setJobVideos] = useState<VideoProps[] | []>([]);
  const [
    isQuestionDeleteConfirmModalOpen,
    setIsQuestionDeleteConfirmModalOpen,
  ] = useState<boolean>(false);
  const [selectedQuestion, setSelectedQuestion] = useState<{
    modalType?: string;
    id?: number | undefined;
    index?: number | null;
  } | null>(null);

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
        question_retakes: data.question_retakes,
        candidate_thinking_time: data.candidate_thinking_time,
        candidate_max_ans_time: data.candidate_max_ans_time,
        tags: data.tags?.map((item) => ({
          tag: item.tag,
          ...(item.id ? { id: Number(item.id) } : {}),
        })),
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

  const handlePopState = (event: PopStateEvent) => {
    const message = "You have unsaved changes. Do you want to leave this page?";
    const userConfirmed = window.confirm(message);
    if (!userConfirmed) {
      setTimeout(() => {
        history.pushState(null, "", window.location.href);
      }, 0);
    }
  };

  const questionDeleteConfirmModalOpen = (
    id: number | undefined,
    index: number,
  ) => {
    setIsQuestionDeleteConfirmModalOpen(true);
    setSelectedQuestion({ id, index });
  };
  const questionDeleteConfirmModalClose = () => {
    setIsQuestionDeleteConfirmModalOpen(false);
    setSelectedQuestion(null);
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
    const videoMap = new Map<number, VideoProps>();
    if (job?.intro_video) {
      videoMap.set(job.intro_video.id, job.intro_video);
    }
    const resetObj = {
      title: job?.title,
      description: job?.description,
      tags: job?.job_tags?.map((a) => {
        return { tag: a?.tag, id: Number(a?.id) };
      }),
      candidate_thinking_time: String(job?.candidate_thinking_time),
      candidate_max_ans_time: String(job?.candidate_max_ans_time),
      theme_id: job?.theme_id === null ? "0" : String(job?.theme_id),
      question_retakes: String(job?.question_retakes),
      employment_type: job?.employment_type,
      work_mode: job?.work_mode,
      experience_min: Number(job?.experience_min),
      experience_max: Number(job?.experience_max),
      location: job?.location ?? "",
      openings: Number(job?.openings),
    };
    const uniqueVideos = Array.from(videoMap.values());
    setJobVideos((prev) => [...prev, ...uniqueVideos]);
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
                  <div className="sm:col-span-1 lg:col-span-2 xl:col-span-2">
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Job Tags
                    </Label>
                    <div>
                      <div className="flex flex-wrap gap-2">
                        {fields?.map((tag, i) => (
                          <div key={tag?.id}>
                            <span className="group flex items-center gap-2 rounded-md border border-white/8 bg-white/3 px-3 focus-within:border-primary">
                              <span>
                                <FaTag className="mr-1" />
                              </span>
                              <span>
                                <input
                                  className="w-20 bg-transparent focus:outline-none h-9"
                                  placeholder="Enter Tag"
                                  {...register(`tags.${i}.tag`, {
                                    required: "Tag is required",
                                  })}
                                />
                              </span>
                              <span className="opacity-0 group-hover:opacity-100">
                                <button
                                  type="button"
                                  className="cursor-pointer"
                                  onClick={() => remove(i)}
                                >
                                  <IoMdClose />
                                </button>
                              </span>
                            </span>
                            {errors?.tags?.[i]?.tag && (
                              <div className="form-error">
                                {errors?.tags?.[i]?.tag?.message}
                              </div>
                            )}
                          </div>
                        ))}

                        <Button
                          type="button"
                          className=""
                          variant={"outline"}
                          onClick={() => append({ tag: "" })}
                        >
                          <FaPlusCircle className="mr-1" />
                          Add Tags
                        </Button>
                      </div>
                    </div>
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
                      Openings <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      placeholder="How many openings for this role"
                      className={``}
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
                  <div className="">
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Experience Min
                    </Label>
                    <Input
                      placeholder="Enter min experience"
                      className={``}
                      {...register("experience_min")}
                    />
                  </div>
                  <div className="">
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Experience Max
                    </Label>
                    <Input
                      placeholder="Enter max experience"
                      className={``}
                      {...register("experience_max")}
                    />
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
              <div className="mt-5 rounded-xl border border-white/8 bg-[#111a22] p-5">
                <h5 className="uppercase text-lg mb-4 tracking-wider font-semibold text-slate-500">
                  Agent Config
                </h5>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  <div>
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Candidate Thinking Time
                    </Label>

                    <Controller
                      control={control}
                      name="candidate_thinking_time"
                      rules={{
                        required: "This field is required",
                      }}
                      render={({ field }) => (
                        <Select
                          key={field.value}
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <SelectTrigger className="">
                            <SelectValue placeholder="Select Time" />
                          </SelectTrigger>
                          <SelectContent align="end">
                            <SelectGroup>
                              {CandidateThinkingTime?.map((item, index) => (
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

                    {errors?.candidate_thinking_time && (
                      <div className="form-error m-0 font-medium! text-xs!">
                        {errors?.candidate_thinking_time?.message}
                      </div>
                    )}
                  </div>
                  <div>
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Candidate Max Answer Length Per Question
                    </Label>

                    <Controller
                      control={control}
                      name="candidate_max_ans_time"
                      rules={{ required: "This field is required" }}
                      render={({ field }) => (
                        <Select
                          key={field.value}
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <SelectTrigger className="">
                            <SelectValue placeholder="Select Time" />
                          </SelectTrigger>
                          <SelectContent align="end">
                            <SelectGroup>
                              {CandidateMaxAnswerLengthPerQuestion?.map(
                                (item, index) => (
                                  <SelectItem
                                    key={index}
                                    value={String(item?.value)}
                                  >
                                    {item?.label}
                                  </SelectItem>
                                ),
                              )}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors?.candidate_max_ans_time && (
                      <div className="form-error m-0 font-medium! text-xs!">
                        {errors?.candidate_max_ans_time?.message}
                      </div>
                    )}
                  </div>
                  <div>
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
                              <NavigationButton
                                type="button"
                                className="justify-start px-2 rounded-sm text-primary"
                                variant={"link"}
                                href="/company/settings/theme"
                              >
                                Create a new theme
                              </NavigationButton>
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
                  <div>
                    <Label className="uppercase text-slate-400 text-xs font-semibold">
                      Question Retakes
                    </Label>

                    <Controller
                      control={control}
                      name="question_retakes"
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
                              {QuestionRetakes?.map((item, index) => (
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
                    {errors?.question_retakes && (
                      <div className="form-error m-0 font-medium! text-xs!">
                        {errors?.question_retakes?.message}
                      </div>
                    )}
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
