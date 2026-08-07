import React, { CSSProperties, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FaRegTrashAlt } from "react-icons/fa";
import { FiMenu } from "react-icons/fi";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Controller, useFormContext } from "react-hook-form";
import VideoRecordBox from "./VideoRecordBox";
import { VideoProps } from "@/types/video";
import { JobFormInputs } from "@/types/job";

interface QuestionProps {
  field: any;
  index: number;
  removeField: (i: number) => void;
  questionLength: number;
  questionDeleteConfirmModalOpen: (
    id: number | undefined,
    index: number,
  ) => void;
  isQuestionDeleting: boolean;
  setJobVideos: React.Dispatch<React.SetStateAction<VideoProps[] | []>>;
  jobVideos: VideoProps[] | [];
}

const Question: React.FC<QuestionProps> = ({
  field,
  index,
  removeField,
  questionLength,
  questionDeleteConfirmModalOpen,
  isQuestionDeleting,
  jobVideos,
  setJobVideos,
}) => {
  const {
    control,
    register,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<JobFormInputs>();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.id });
  const style: CSSProperties = {
    transform: isDragging
      ? `${CSS.Transform.toString(transform)} scale(1.03)`
      : CSS.Transform.toString(transform),
    position: isDragging ? "relative" : "static",
    zIndex: isDragging ? "1" : "",
    boxShadow: isDragging ? "0px 5px 20px rgb(0 0 0 / 10%)" : "",
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border border-white/8 bg-[#111a22] p-4`}
    >
      <div className="flex gap-3 flex-wrap">
        <div className="flex flex-col justify-between order-0">
          <Badge
            variant={"secondary"}
            className="rounded-full h-10 w-10 grid place-items-center text-xl text-slate-400"
          >
            {index + 1}
          </Badge>
          <Button
            {...attributes}
            {...listeners}
            type="button"
            variant={"secondary"}
            aria-describedby="DndDescribedBy"
            className="rounded-full touch-none h-10 w-10 grid place-items-center text-xl text-slate-400"
          >
            <FiMenu />
          </Button>
        </div>
        <div className="grow md:w-88 md:shrink-0 order-1 md:grow-0">
          <Controller
            control={control}
            name={`questions.${index}.video_library_id`}
            rules={{ required: "Question video is required" }}
            render={({ field: { onChange, value } }) => (
              <VideoRecordBox
                modalType="question"
                value={value}
                index={index}
                jobVideos={jobVideos}
                setJobVideos={setJobVideos}
              />
            )}
          />
          {errors?.questions?.[index]?.video_library_id && (
            <div className="form-error">
              {errors?.questions?.[index]?.video_library_id?.message}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3 order-2 md:order-3">
          <Button
            type="button"
            variant={"ghost"}
            size="icon"
            className="rounded-full text-slate-400"
            onClick={() =>
              questionDeleteConfirmModalOpen(
                watch(`questions.${index}.id`),
                index,
              )
            }
            disabled={index === 0 || isQuestionDeleting}
          >
            <FaRegTrashAlt />
          </Button>
        </div>
        <div className="w-full md:w-auto grow flex flex-col gap-3 order-3 md:order-2">
          <input type="hidden" {...register(`questions.${index}.id`)} />
          <input type="hidden" {...register(`questions.${index}.sort`)} />
          <div>
            <Input
              type="text"
              placeholder="Question title"
              className="md:h-12 md:text-xl! font-semibold"
              {...register(`questions.${index}.question`, {
                required: "Title is required",
              })}
            />
            {errors?.questions?.[index]?.question && (
              <div className="form-error">
                {errors?.questions?.[index]?.question?.message}
              </div>
            )}
          </div>
          <div>
            <Textarea
              placeholder="Please explain question"
              className=""
              rows={6}
              {...register(`questions.${index}.question_explanation`, {
                required: "Description is required",
              })}
            />
            {errors?.questions?.[index]?.question_explanation && (
              <div className="form-error">
                {errors?.questions?.[index]?.question_explanation?.message}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Question;
