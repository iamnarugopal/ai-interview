"use client";
import React, { forwardRef, useRef, useState } from "react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import NotFound from "@/components/ui/not-found";
import { SubmitHandler, useForm } from "react-hook-form";
import { IoIosCloudUpload, IoIosVideocam } from "react-icons/io";
import { fileSizeToMB, validateFileExtensions } from "@/utils/common";
import { toast } from "react-toastify";
import Loader from "@/components/ui/loader";
import { FaPlus } from "react-icons/fa6";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import {
  useDeleteVideoMutation,
  useGetVideosQuery,
  useUpdateVideoMutation,
  useUploadVideoMutation,
} from "@/services/video";
import { VideoProps } from "@/types/video";
import { VideoPlayer } from "./VideoPlayer";
import VideoCard from "./VideoCard";
import { VirtuosoGrid, GridComponents } from "react-virtuoso";

interface UploadFormInputs {
  display_name: string;
  video: File;
}

interface UpdateFormInputs {
  display_name: string;
}

interface VideoLibraryProps {
  isSelectButtonShow?: boolean;
  handleSelectVideoCallback?: (a: VideoProps) => void;
  scrollParent?: HTMLElement | null;
  jobVideos?: VideoProps[] | [];
}

const gridComponents: GridComponents = {
  List: forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
    ({ style, children, ...props }, ref) => (
      <div
        ref={ref}
        {...props}
        className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4"
        style={{ ...style, contain: "layout" }}
      >
        {children}
      </div>
    ),
  ),
  Item: forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
    ({ children, style, ...props }, ref) => (
      <div ref={ref} {...props} style={style}>
        {children}
      </div>
    ),
  ),
};

const VideoLibrary: React.FC<VideoLibraryProps> = ({
  isSelectButtonShow = false,
  handleSelectVideoCallback,
  jobVideos,
  scrollParent,
}) => {
  const {
    register: uploadRegister,
    handleSubmit: uploadHandleSubmit,
    formState: { errors: uploadErrors },
    watch: uploadWatch,
    setValue: uploadSetValue,
    reset: uploadReset,
  } = useForm<UploadFormInputs>();

  const {
    register: updateRegister,
    handleSubmit: updateHandleSubmit,
    formState: { errors: updateErrors },
    setValue: updateSetValue,
    reset: updateReset,
  } = useForm<UpdateFormInputs>();

  const videoInputRef = useRef<HTMLInputElement>(null);
  const {
    data: videoList,
    refetch,
    isLoading: videoListLoading,
  } = useGetVideosQuery();
  const [uploadVideo, { isLoading: uploadVideoLoading }] =
    useUploadVideoMutation();
  const [deleteVideo, { isLoading: deleteVideoLoading }] =
    useDeleteVideoMutation();
  const [updateVideo, { isLoading: updateVideoLoading }] =
    useUpdateVideoMutation();

  const videoPlayRef = useRef<HTMLVideoElement | null>(null);
  const [isShowUploadModal, setIsShowUploadModal] = useState<boolean>(false);
  const [isShowEditModal, setIsShowEditModal] = useState<VideoProps | null>(
    null,
  );
  const [isVideoDeleteConfirmModalOpen, setIsVideoDeleteConfirmModalOpen] =
    useState<string | null>(null);
  const [tabValue, setTabValue] = useState<string>("video_library");
  const [previewVideo, setIsPreviewVideo] = useState<{
    isOpen: boolean;
    video: VideoProps | null;
    isPlaying: boolean;
  }>({
    isOpen: false,
    video: null,
    isPlaying: false,
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  const closeUploadModal = () => {
    setIsShowUploadModal(false);
    uploadReset({
      video: undefined,
      display_name: "",
    });
  };

  const showEditModal = (video: VideoProps) => {
    setIsShowEditModal(video);
    updateReset({
      display_name: video?.display_name,
    });
  };

  const closeEditModal = () => {
    setIsShowEditModal(null);
    updateReset({
      display_name: "",
    });
  };

  const tabValueChange = (val: string) => {
    setTabValue(val);
  };

  const videoDeleteConfirmModalClose = () =>
    setIsVideoDeleteConfirmModalOpen(null);

  const showVideoModal = (video: VideoProps) => {
    setIsPreviewVideo({
      isOpen: true,
      video,
      isPlaying: true,
    });
  };
  const closeVideoModal = () => {
    if (videoPlayRef.current) {
      videoPlayRef.current.pause();
      videoPlayRef.current.removeAttribute("src");
      videoPlayRef.current.load();
    }
    setIsPreviewVideo({
      isOpen: false,
      video: null,
      isPlaying: false,
    });
  };
  const showUploadModal = () => {
    setIsShowUploadModal(true);
  };

  const onSubmit: SubmitHandler<UploadFormInputs> = async (data) => {
    const fileList = data?.video as File;
    if (!fileList) {
      toast.error("No file selected.");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("display_name", data?.display_name);
      formData.append("video", fileList);
      const res = await uploadVideo(formData).unwrap();
      if (res?.success) {
        refetch();
        toast.success(res?.message);
        closeUploadModal();
      } else {
        throw new Error(res?.message);
      }
    } catch (error: any) {
      toast.error(error?.message || "Something went wrong.");
    }
  };

  const onUpdateSubmit: SubmitHandler<UpdateFormInputs> = async (data) => {
    try {
      const formData = new FormData();
      formData.append("display_name", data?.display_name);
      // formData.append("video", data?.video);
      const res = await updateVideo({
        id: Number(isShowEditModal?.id),
        data: formData,
      }).unwrap();

      if (res?.success) {
        refetch();
        toast.success(res?.message);
        closeEditModal();
      } else {
        throw new Error(res?.message);
      }
    } catch (error: any) {
      toast.error(error?.message || "Something went wrong.");
    }
  };

  const onDeleteVideo = async () => {
    try {
      if (!isVideoDeleteConfirmModalOpen) {
        toast.error("Video id is not selected.");
        return;
      }
      const res = await deleteVideo(
        Number(isVideoDeleteConfirmModalOpen),
      ).unwrap();

      if (res?.success) {
        refetch();
        toast.success(res?.message);
        videoDeleteConfirmModalClose();
      } else {
        throw new Error(res?.message);
      }
    } catch (error: any) {
      toast.error(error?.message || "Something went wrong.");
    }
  };

  uploadRegister("video", {
    required: "Video is required",
    validate: (e: File) =>
      validateFileExtensions(
        e,
        ["mp4", "mov", "avi", "mkv", "webm"],
        50 * 1024 * 1024,
      ) || "Please upload valid file & size.",
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadSetValue("video", file, {
        shouldValidate: true,
        shouldDirty: true,
        shouldTouch: true,
      });
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      uploadSetValue("video", file, {
        shouldValidate: true,
        shouldDirty: true,
        shouldTouch: true,
      });
    }
  };

  const uploadVideoWatch = uploadWatch("video") as File | null;

  const virtuosoProps =
    isSelectButtonShow && scrollParent
      ? { customScrollParent: scrollParent }
      : { useWindowScroll: true };

  return (
    <>
      <section
        className={`${!isSelectButtonShow ? "flex min-h-full flex-1 flex-col py-5 lg:py-6" : "p-4"}`}
      >
        <div className={`${!isSelectButtonShow ? "container" : ""}`}>
          <div
            className={`${!isSelectButtonShow ? "rounded-xl border border-white/8 bg-[#111a22] p-4" : ""}`}
          >
            {!isSelectButtonShow && (
              <div className="flex justify-between w-full">
                <div>
                  <h5 className="mb-5 font-bold">Video Library</h5>
                </div>
                <div>
                  <Button type="button" size="sm" onClick={showUploadModal}>
                    <span>
                      <FaPlus />
                    </span>
                    Add New Video
                  </Button>
                </div>
              </div>
            )}
            {videoListLoading ? (
              <Loader />
            ) : (
              <div>
                <Tabs
                  value={tabValue}
                  onValueChange={tabValueChange}
                  className="w-full"
                >
                  {isSelectButtonShow && (
                    <div className="w-full flex flex-col gap-4 mb-4 lg:flex-row justify-between">
                      <TabsList className="h-auto w-full grow justify-start overflow-auto rounded-md border border-white/8 bg-[#111a22] p-0">
                        <TabsTrigger
                          value="video_library"
                          className="py-2 h-11 px-6 sm:px-10 border-b-2 bg-transparent border-transparent rounded-none data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none"
                        >
                          Video Library
                        </TabsTrigger>
                        <TabsTrigger
                          value="uploadnewvideo"
                          className="py-2 h-11 px-6 sm:px-10 border-b-2 bg-transparent border-transparent rounded-none data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none"
                        >
                          Upload Video
                        </TabsTrigger>
                      </TabsList>
                    </div>
                  )}
                  <TabsContent value="video_library">
                    {videoList?.data && videoList?.data?.videos?.length > 0 ? (
                      <div>
                        <div className="">
                          <VirtuosoGrid
                            {...virtuosoProps}
                            totalCount={videoList?.data?.videos?.length}
                            components={gridComponents}
                            itemContent={(index) => (
                              <VideoCard
                                index={index}
                                item={videoList?.data?.videos[index]!}
                                showVideoModal={showVideoModal}
                                showEditModal={showEditModal}
                                jobVideos={jobVideos}
                                handleSelectVideoCallback={
                                  handleSelectVideoCallback
                                }
                                isSelectButtonShow={isSelectButtonShow}
                                setIsVideoDeleteConfirmModalOpen={
                                  setIsVideoDeleteConfirmModalOpen
                                }
                              />
                            )}
                          />
                        </div>
                      </div>
                    ) : (
                      <NotFound title="Videos not found" />
                    )}
                  </TabsContent>
                  <TabsContent value="uploadnewvideo">
                    <div>
                      <form onSubmit={uploadHandleSubmit(onSubmit)}>
                        <div className="flex gap-5 flex-col">
                          <div>
                            <Label>Display Name</Label>
                            <Input
                              type="text"
                              {...uploadRegister("display_name", {
                                required: "Display name is required",
                              })}
                              disabled={uploadVideoLoading}
                            />
                            {uploadErrors?.display_name && (
                              <div className="form-error">
                                {uploadErrors?.display_name?.message}
                              </div>
                            )}
                          </div>
                          <div>
                            <Label>Select Video</Label>
                            <label
                              className="text-center rounded border-2 border-dashed border-white/15 block p-4 px-10 hover:border-white/30 hover:cursor-pointer"
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={handleDrop}
                            >
                              <input
                                type="file"
                                className="hidden"
                                ref={videoInputRef}
                                onChange={handleFileChange}
                                accept=".mp4, .mov, .avi, .mkv, .webm"
                                disabled={uploadVideoLoading}
                              />

                              {uploadVideoWatch ? (
                                <div>
                                  <div className="text-7xl text-slate-400">
                                    <IoIosVideocam />
                                  </div>
                                  <p className="text-slate-300">
                                    {uploadVideoWatch?.name}
                                  </p>
                                  <p className="text-slate-400">
                                    Size: {fileSizeToMB(uploadVideoWatch?.size)}
                                  </p>
                                  <p className="text-slate-400">
                                    Type: {uploadVideoWatch?.type}
                                  </p>
                                </div>
                              ) : (
                                <div>
                                  <div className="text-7xl text-slate-400">
                                    <IoIosCloudUpload />
                                  </div>
                                  <p className="text-slate-400">
                                    Drag & Drop the file or Click to Select
                                    <span className="text-xs block mt-1">
                                      Allowed File Types: .mp4, .mov, .avi,
                                      .mkv, .webm
                                    </span>
                                    <span className="text-xs text-danger block mt-1">
                                      Max Upload Size: 50mb
                                    </span>
                                  </p>
                                </div>
                              )}
                            </label>
                            {uploadErrors?.video && (
                              <div className="form-error">
                                {uploadErrors?.video?.message}
                              </div>
                            )}
                          </div>
                          <div>
                            <Button type="submit" disabled={uploadVideoLoading}>
                              {uploadVideoLoading ? "Uploading..." : "Upload"}
                            </Button>
                          </div>
                        </div>
                      </form>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </div>
        </div>
      </section>

      <Dialog open={isShowUploadModal} onOpenChange={closeUploadModal}>
        <DialogContent
          className="sm:max-w-200"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>Upload Video</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div>
              <form onSubmit={uploadHandleSubmit(onSubmit)}>
                <div className="flex gap-5 flex-col">
                  <div>
                    <Label>Display Name</Label>
                    <Input
                      type="text"
                      {...uploadRegister("display_name", {
                        required: "Display name is required",
                      })}
                      disabled={uploadVideoLoading}
                    />
                    {uploadErrors?.display_name && (
                      <div className="form-error">
                        {uploadErrors?.display_name?.message}
                      </div>
                    )}
                  </div>
                  <div>
                    <Label>Select Video</Label>
                    <label
                      className="text-center rounded border-2 border-dashed border-white/15 block p-4 px-10 hover:border-white/30 hover:cursor-pointer"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleDrop}
                    >
                      <input
                        type="file"
                        className="hidden"
                        ref={videoInputRef}
                        onChange={handleFileChange}
                        accept=".mp4, .mov, .avi, .mkv, .webm"
                        disabled={uploadVideoLoading}
                      />

                      {uploadVideoWatch ? (
                        <div>
                          <div className="text-7xl text-slate-400">
                            <IoIosVideocam />
                          </div>
                          <p className="text-slate-300">
                            {uploadVideoWatch?.name}
                          </p>
                          <p className="text-slate-400">
                            Size: {fileSizeToMB(uploadVideoWatch?.size)}
                          </p>
                          <p className="text-slate-400">
                            Type: {uploadVideoWatch?.type}
                          </p>
                        </div>
                      ) : (
                        <div>
                          <div className="text-7xl text-slate-400">
                            <IoIosCloudUpload />
                          </div>
                          <p className="text-slate-400">
                            Drag & Drop the file or Click to Select
                            <span className="text-xs block mt-1">
                              Allowed File Types: .mp4, .mov, .avi, .mkv, .webm
                            </span>
                            <span className="text-xs text-danger block mt-1">
                              Max Upload Size: 50mb
                            </span>
                          </p>
                        </div>
                      )}
                    </label>
                    {uploadErrors?.video && (
                      <div className="form-error">
                        {uploadErrors?.video?.message}
                      </div>
                    )}
                  </div>
                  <div>
                    <Button type="submit" disabled={uploadVideoLoading}>
                      {uploadVideoLoading ? "Uploading..." : "Upload"}
                    </Button>
                  </div>
                </div>
              </form>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
      <Dialog open={previewVideo?.isOpen} onOpenChange={closeVideoModal}>
        <DialogContent
          className="sm:max-w-150"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>Preview Video</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {previewVideo?.video?.cloudinary_stream_url && (
              <div className="aspect-video overflow-hidden rounded-xl bg-white/5">
                <VideoPlayer src={previewVideo?.video?.cloudinary_stream_url} />
              </div>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(isVideoDeleteConfirmModalOpen)}
        onOpenChange={videoDeleteConfirmModalClose}
      >
        <DialogContent className="sm:max-w-125">
          <DialogHeader>
            <DialogTitle>Delete Video</DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to delete this video?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="flex gap-3">
              <Button
                onClick={onDeleteVideo}
                type="button"
                disabled={deleteVideoLoading}
              >
                {deleteVideoLoading ? "Deleting..." : "Delete"}
              </Button>
              <Button
                type="button"
                variant={"outline"}
                disabled={deleteVideoLoading}
                onClick={videoDeleteConfirmModalClose}
              >
                Close
              </Button>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(isShowEditModal)} onOpenChange={closeEditModal}>
        <DialogContent
          className="sm:max-w-200"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>Edit</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div>
              <form onSubmit={updateHandleSubmit(onUpdateSubmit)}>
                <div className="grid gap-2">
                  <Label>
                    Video Name<span className="text-destructive">*</span>
                  </Label>
                  <Input
                    type="text"
                    {...updateRegister("display_name", {
                      required: "Display Name is required",
                    })}
                  />
                  {updateErrors?.display_name && (
                    <div className="form-error">
                      {updateErrors?.display_name?.message}
                    </div>
                  )}
                </div>
                <div className="mt-5">
                  <Button type="submit" disabled={updateVideoLoading}>
                    {updateVideoLoading ? "Updating..." : "Update"}
                  </Button>
                </div>
              </form>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default VideoLibrary;
