"use client";
import { Button } from "@/components/ui/button";
import React, { useEffect, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FaPlus, FaSearch, FaTags, FaTimes } from "react-icons/fa";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "react-toastify";
import NotFound from "@/components/ui/not-found";
import Loader from "@/components/ui/loader";
import { SubmitHandler, useForm } from "react-hook-form";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import JobCard from "@/components/templates/frontend/job/JobCard";
import {
  useCreateJobMutation,
  useGetJobsQuery,
  useUpdateJobStatusMutation,
} from "@/services/job";
import { JobProps } from "@/types/job";

interface AddJobFormInputs {
  title: string;
}

const JobsPage = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddJobFormInputs>();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const status = searchParams.get("status") ?? "active";
  const search = searchParams.get("search") ?? undefined;

  const {
    data: jobList,
    isLoading: jobListLoading,
    refetch,
  } = useGetJobsQuery(status || search ? { status, search } : undefined);
  const [createJob, { isLoading: createJobLoading }] = useCreateJobMutation();
  const [updateJobStatus, { isLoading: isUpdateJobStatusLoading }] =
    useUpdateJobStatusMutation();
  const [isJobStatusChangeModalOpen, setIsJobStatusChangeModalOpen] =
    useState<boolean>(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const [searchText, setSearchText] = useState<string>("");
  const [searchError, setSearchError] = useState<boolean>(false);
  const [jobTabType, setJobTabType] = useState<string>("active");
  const [isJobCreateModalOpen, setIsJobCreateModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<{
    job: JobProps | null;
    type: string;
  }>({
    type: "",
    job: null,
  });

  const jobCreateModalOpen = () => {
    setIsJobCreateModalOpen(true);
  };
  const jobCreateModalClose = () => {
    setIsJobCreateModalOpen(false);
  };

  const jobStatusChangeModalOpen = (type: string, job: JobProps) => {
    setIsJobStatusChangeModalOpen(true);
    setSelectedJob({ type, job });
  };
  const jobStatusChangeModalClose = () => {
    setIsJobStatusChangeModalOpen(false);
    setSelectedJob({ type: "", job: null });
  };

  const changeJobList = (e: string) => {
    router.push(`${pathname}?status=${e}`);
  };

  const onJobSubmit: SubmitHandler<AddJobFormInputs> = async (data) => {
    try {
      const res = await createJob(data).unwrap();
      if (res && res?.success) {
        reset();
        toast.success(res?.message);
        router.push(`/company/jobs/${res?.data?.unique_id}/edit`);
        jobCreateModalClose();
      } else {
        const errorMessage =
          typeof res === "string" ? res : "Something went wrong!";
        throw new Error(errorMessage);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message);
    }
  };

  const changeStatus = async () => {
    try {
      if (!selectedJob?.job?.unique_id) return;
      const res = await updateJobStatus(selectedJob?.job?.unique_id).unwrap();
      if (res && res?.success) {
        refetch();
        toast.success(res?.message);
        jobStatusChangeModalClose();
      } else {
        throw new Error(res?.message);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.data?.message || err?.message);
    }
  };

  const searchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!searchText) {
      setSearchError(true);
      if (searchRef.current) {
        searchRef.current.focus();
      }
      return;
    }
    router.push(`${pathname}/?status=${jobTabType}&search=${searchText}`);
  };

  const clearSearch = () => {
    setSearchError(false);
    setSearchText("");
    router.push(`${pathname}?status=${jobTabType}`);
  };

  useEffect(() => {
    setJobTabType(searchParams?.get("status") || "active");
    let search = searchParams?.get("search");
    if (search) {
      setSearchText(search);
    }
  }, [searchParams]);

  return (
    <>
      <section className="flex min-h-full flex-1 flex-col py-5 lg:py-6">
        <div className="container">
          <h1 className="mb-5">Jobs</h1>
          <div>
            <Tabs value={jobTabType} onValueChange={changeJobList} className="">
              <div className="flex flex-col gap-4 justify-between mb-7 sm:flex-row">
                <div className="">
                  <TabsList className="grid h-auto w-full grid-cols-2 overflow-hidden rounded-md border border-white/8 bg-[#111a22] p-0">
                    <TabsTrigger
                      disabled={jobListLoading}
                      value="active"
                      className="py-3 px-6 sm:px-10 border-b-2 bg-transparent border-transparent rounded-none data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none cursor-pointer"
                    >
                      Active ({jobList?.data?.activeJobsCount})
                    </TabsTrigger>
                    <TabsTrigger
                      disabled={jobListLoading}
                      value="inactive"
                      className="py-3 px-6 sm:px-10 border-b-2 bg-transparent border-transparent rounded-none data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none hover:text-primary cursor-pointer"
                    >
                      Inactive ({jobList?.data?.inactiveJobsCount})
                    </TabsTrigger>
                  </TabsList>
                </div>
                <div>
                  <div className="flex gap-3">
                    <div className="grow">
                      <form onSubmit={searchSubmit}>
                        <div className="flex grow rounded-md border border-white/8 bg-[#111a22]">
                          <div className="relative grow">
                            <Input
                              ref={searchRef}
                              type="text"
                              className="rounded-r-none md:min-w-60 h-11.5"
                              placeholder="Search positions here"
                              value={searchText}
                              onChange={(e) => {
                                setSearchText(e.target.value);
                                if (e.target.value) {
                                  setSearchError(false);
                                }
                              }}
                            />
                          </div>
                          <div className="shrink-0">
                            {!!searchText && (
                              <Button
                                type="button"
                                variant={"outline"}
                                className="h-full rounded-none border-l-0"
                                onClick={clearSearch}
                              >
                                <FaTimes />
                              </Button>
                            )}
                            <Button
                              type="submit"
                              variant={"outline"}
                              className="rounded-l-none  border-l-0  h-full"
                            >
                              <FaSearch />
                            </Button>
                          </div>
                        </div>
                        {searchError && (
                          <div className="form-error">Search is required</div>
                        )}
                      </form>
                    </div>

                    <div className="shrink-0">
                      <Button
                        type="button"
                        onClick={jobCreateModalOpen}
                        className="h-11"
                      >
                        <FaPlus />{" "}
                        <span className="hidden lg:block">Create</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {jobListLoading ? (
                <Loader />
              ) : (
                <>
                  <TabsContent value="active">
                    {!!jobList &&
                    jobList?.data?.jobs &&
                    jobList?.data?.jobs?.length > 0 ? (
                      <div className="flex flex-col gap-3">
                        {jobList?.data?.jobs?.map((item) => (
                          <JobCard
                            type="active"
                            key={item?.job?.unique_id}
                            item={item}
                            jobStatusChangeModalOpen={jobStatusChangeModalOpen}
                          />
                        ))}
                      </div>
                    ) : (
                      <NotFound />
                    )}
                  </TabsContent>
                  <TabsContent value="inactive">
                    {!!jobList &&
                    jobList?.data?.jobs &&
                    jobList?.data?.jobs?.length > 0 ? (
                      <div className="flex flex-col gap-3">
                        {jobList?.data?.jobs?.map((item) => (
                          <JobCard
                            type="inactive"
                            key={item?.job?.unique_id}
                            item={item}
                            jobStatusChangeModalOpen={jobStatusChangeModalOpen}
                          />
                        ))}
                      </div>
                    ) : (
                      <NotFound />
                    )}
                  </TabsContent>
                </>
              )}
            </Tabs>
          </div>
        </div>
      </section>

      <Dialog open={isJobCreateModalOpen} onOpenChange={jobCreateModalClose}>
        <DialogContent
          className="sm:max-w-125"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>Create Job</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div>
              <form onSubmit={handleSubmit(onJobSubmit)}>
                <div className="flex flex-col gap-4">
                  <div>
                    <Label>
                      Job Title <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      type="text"
                      {...register("title", {
                        required: "Job title is required",
                      })}
                    />
                    {errors?.title && (
                      <div className="form-error">{errors?.title?.message}</div>
                    )}
                  </div>
                  <div>
                    <Button type="submit" disabled={createJobLoading}>
                      {createJobLoading ? "Creating..." : "Create"}
                    </Button>
                  </div>
                </div>
              </form>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
      <Dialog
        open={isJobStatusChangeModalOpen}
        onOpenChange={jobStatusChangeModalClose}
      >
        <DialogContent
          className="sm:max-w-125"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>Change Status</DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to change status of this job?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="flex gap-3">
              <Button
                type="button"
                disabled={isUpdateJobStatusLoading}
                onClick={changeStatus}
                variant={
                  selectedJob?.type === "open" ? "default" : "destructive"
                }
              >
                {selectedJob?.type === "open" ? (
                  <>
                    {isUpdateJobStatusLoading ? "Opening..." : "Open This Job"}
                  </>
                ) : (
                  <>
                    {isUpdateJobStatusLoading ? "Closing..." : "Close This Job"}
                  </>
                )}
              </Button>
              <Button
                variant={"outline"}
                type="button"
                onClick={jobStatusChangeModalClose}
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

export default JobsPage;
