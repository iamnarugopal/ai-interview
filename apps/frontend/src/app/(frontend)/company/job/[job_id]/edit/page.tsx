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
  QuestionRetakes,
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

const EditJobPage = ({ params }: { params: Promise<{ job_id: string }> }) => {
  const methods = useForm<JobFormInputs>({
    defaultValues: {
      candidate_thinking_time: "15",
      candidate_max_ans_time: "120",
      theme_id: "0",
      question_retakes: "0",
      questions: [
        {
          question: "",
          question_explanation: "",
          sort: "1",
        },
      ],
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
  const [isQuestionDeleting, setIsQuestionDeleting] = useState(false);

  const {
    fields: questionFields,
    append: appendQuestion,
    remove: removeQuestion,
    move,
  } = useFieldArray({
    control,
    name: "questions",
  });

  const onJobSubmit: SubmitHandler<JobFormInputs> = async (data) => {
    try {
      const body: UploadJobPayload = {
        ...data,
        intro_video_library_id: Number(data.intro_video_library_id),
        theme_id: data.theme_id != "0" ? Number(data.theme_id) : null,
        question_retakes: data.question_retakes,
        candidate_thinking_time: data.candidate_thinking_time,
        candidate_max_ans_time: data.candidate_max_ans_time,
        tags: data.tags?.map((item) => ({
          tag: item.tag,
          ...(item.id ? { id: Number(item.id) } : {}),
        })),
        questions: data.questions?.map((q) => ({
          ...(q.id ? { id: Number(q.id) } : {}),
          video_library_id: Number(q.video_library_id),
          question: q.question,
          question_explanation: q.question_explanation,
          sort: Number(q.sort),
        })),
      };
      const res = await updateJob({
        id: String(jobData?.data?.id),
        data: body,
      }).unwrap();
      if (res?.success) {
        toast.success(res?.message);
      } else {
        throw new Error(res?.message);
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

  const appendField = () => {
    appendQuestion({
      video_library_id: "",
      question: "",
      question_explanation: "",
      sort: String(fields.length + 1),
    });
  };

  const removeField = (i: number) => {
    removeQuestion(i);
  };

  const deleteQuestion = async () => {
    if (!selectedQuestion?.id) {
      if (!!selectedQuestion?.index) {
        removeField(Number(selectedQuestion?.index));
        questionDeleteConfirmModalClose();
      }
    } else {
      try {
        const res = await deleteJobQuestion(
          String(selectedQuestion?.id),
        ).unwrap();
        console.log(res);
        if (res?.success) {
          toast.success(res?.message);

          if (!!selectedQuestion?.index) {
            removeField(Number(selectedQuestion?.index));
            questionDeleteConfirmModalClose();
          }
        } else {
          throw new Error(res?.message);
        }
      } catch (err: any) {
        console.error(err);
        toast.error(err.message || err || "Something went wrong!");
      }
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const reorder = (fields: any[], startIndex: number, endIndex: number) => {
    const result = [...fields]; // Create a shallow copy of the array
    const [removed] = result.splice(startIndex, 1); // Remove the item from the source index
    result.splice(endIndex, 0, removed); // Insert it at the destination index
    return result;
  };

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const fields = getValues()?.questions;
      const oldIndex = active?.data?.current?.sortable?.index;
      const newIndex = over?.data?.current?.sortable?.index;
      // move(oldIndex, newIndex);
      const reorderedFields = reorder(fields, oldIndex, newIndex);
      const updatedFields = reorderedFields?.map((field, index) => ({
        ...field,
        sort: String(index + 1),
      }));
      reset({
        ...methods.getValues(), // Preserve existing form values
        questions: updatedFields, // Update the `questions` field with reordered data
      });
    }
  }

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
      tags: job?.job_tags?.map((a) => {
        return { tag: a?.tag, id: Number(a?.id) };
      }),
      candidate_thinking_time: String(job?.candidate_thinking_time),
      candidate_max_ans_time: String(job?.candidate_max_ans_time),
      theme_id: job?.theme_id === null ? "0" : String(job?.theme_id),
      question_retakes: String(job?.question_retakes),
      intro_video_library_id: String(job?.intro_video_library_id),
      questions:
        job?.job_questions?.length > 0
          ? job?.job_questions?.map((question) => {
              if (question?.video) {
                videoMap.set(question.video.id, question.video);
              }
              return {
                id: Number(question?.id),
                video_library_id: String(question?.video_library_id),
                question: question?.question,
                question_explanation: question?.question_explanation,
                sort: String(question?.sort),
              };
            })
          : [
              {
                video_library_id: "",
                question: "",
                question_explanation: "",
                sort: "1",
              },
            ],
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
      <section className="py-5 pb-1 lg:py-6 bg-gray-50">
        <div className="container">
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(onJobSubmit)}>
              <div className="bg-white border rounded-md p-5">
                <div className="">
                  <Input
                    placeholder="(Write the job title here)"
                    className={`h-auto text-4xl! py-3 focus:border focus:border-primary font-bold bg-gray-50`}
                    {...register("title", {
                      required: "Job title is required",
                    })}
                  />
                  {errors?.title && (
                    <div className="form-error">{errors?.title?.message}</div>
                  )}
                </div>
                <div className="mt-3 flex gap-2 justify-between flex-col sm:flex-row">
                  <div className="flex flex-wrap gap-2">
                    {fields?.map((tag, i) => (
                      <div key={tag?.id}>
                        <span className="bg-gray-50 border rounded-md flex items-center px-3 gap-2 group focus-within:border-primary">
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
                              className=""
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
                      variant={"ghost"}
                      onClick={() => append({ tag: "" })}
                    >
                      <FaPlusCircle className="mr-1" />
                      Add Tags
                    </Button>
                  </div>
                  <div className="shrink">
                    <Button size="sm" asChild>
                      <Link
                        href={`/company/job/${resolvedParams?.job_id}/invites`}
                      >
                        Manage Candidates
                      </Link>
                    </Button>
                  </div>{" "}
                </div>
              </div>
              <div className="bg-white border rounded-md p-5 mt-5">
                <div className="flex flex-col gap-5 lg:flex-row">
                  <div className="flex flex-col gap-5 lg:grow sm:flex-row">
                    <div className="grow">
                      <h4 className="font-semibold mb-3">
                        Manage Video Interview
                      </h4>
                      <div className="sm:shrink-0 sm:w-1/2 lg:w-100">
                        <Controller
                          control={control}
                          name="intro_video_library_id"
                          rules={{ required: "Intro video is required" }}
                          render={({ field: { onChange, value } }) => (
                            <VideoRecordBox
                              modalType="intro"
                              value={value}
                              setJobVideos={setJobVideos}
                              jobVideos={jobVideos}
                            />
                          )}
                        />
                      </div>
                      {errors?.intro_video_library_id && (
                        <div className="form-error">
                          {errors?.intro_video_library_id?.message}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="">
                    <table className="w-full border-spacing-3 border-separate xl:border-spacing-5">
                      <tbody>
                        <tr>
                          <td className="w-1/2 align-top">
                            <Label className="uppercase text-right py-1 text-gray-400 m-0 text-xs font-semibold">
                              Candidate Thinking Time
                            </Label>
                          </td>
                          <td>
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
                                      {CandidateThinkingTime?.map(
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

                            {errors?.candidate_thinking_time && (
                              <div className="form-error m-0 font-medium! text-xs!">
                                {errors?.candidate_thinking_time?.message}
                              </div>
                            )}
                          </td>
                        </tr>

                        <tr>
                          <td>
                            {" "}
                            <Label className="uppercase text-right  text-gray-400 m-0 text-xs font-semibold">
                              Candidate Max Answer Length Per Question
                            </Label>
                          </td>
                          <td>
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
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <Label className="uppercase text-right  text-gray-400 m-0 text-xs font-semibold">
                              Branding Color And Logo
                            </Label>
                          </td>
                          <td>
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
                                      <SelectItem value="0">
                                        No Theme
                                      </SelectItem>
                                      {themelist?.data?.map((item, index) => (
                                        <SelectItem
                                          key={index}
                                          value={String(item?.id)}
                                        >
                                          <span className="flex gap-2">
                                            <span className="grow">
                                              {item?.title}
                                            </span>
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
                                        href="/company/account/manage-theme"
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
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <Label className="uppercase text-right py-2  text-gray-400 m-0 text-xs font-semibold">
                              Question Retakes
                            </Label>
                          </td>
                          <td>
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
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-4">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                  modifiers={[restrictToVerticalAxis]}
                >
                  <SortableContext
                    items={questionFields}
                    strategy={verticalListSortingStrategy}
                  >
                    {questionFields.map((field, index) => (
                      <Question
                        key={field.id}
                        field={field}
                        index={index}
                        removeField={removeField}
                        questionLength={questionFields?.length}
                        questionDeleteConfirmModalOpen={
                          questionDeleteConfirmModalOpen
                        }
                        isQuestionDeleting={isQuestionDeleting}
                        setJobVideos={setJobVideos}
                        jobVideos={jobVideos}
                      />
                    ))}
                  </SortableContext>
                </DndContext>
              </div>

              <div className="mt-4">
                <Button
                  variant={"ghost"}
                  className="text-lg w-full bg-white border-2 border-dashed py-3 h-auto text-gray-400 hover:border-primary hover:bg-white hover:text-primary"
                  type="button"
                  onClick={appendField}
                >
                  <FaPlus />
                  Add question
                </Button>
              </div>

              <div className="mt-5 flex justify-center">
                <div>
                  <Button
                    type="submit"
                    className="px-10"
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
      <Dialog
        open={isQuestionDeleteConfirmModalOpen}
        onOpenChange={questionDeleteConfirmModalClose}
      >
        <DialogContent className="sm:max-w-125">
          <DialogHeader>
            <DialogTitle>Delete</DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to delete this question?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="flex gap-3">
              <Button
                onClick={deleteQuestion}
                type="button"
                disabled={isDeleteQuestionLoading}
              >
                {isDeleteQuestionLoading ? "Deleting..." : "Delete"}
              </Button>
              <Button
                type="button"
                variant={"outline"}
                disabled={isDeleteQuestionLoading}
                onClick={questionDeleteConfirmModalClose}
              >
                Close
              </Button>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default EditJobPage;
