"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FaPen, FaSearch, FaTimes } from "react-icons/fa";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useSearchParams,
  useRouter,
  usePathname,
  useParams,
} from "next/navigation";
import { toast } from "react-toastify";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { SelectDataProps } from "@/types/common";
import ReactSelect from "@/components/ui/ReactSelect";
import NotFound from "@/components/ui/not-found";
import Loader from "@/components/ui/loader";
import CandidateInvitedCard from "@/components/templates/frontend/job/CandidateInvitedCard";
import CandidateCard from "@/components/templates/frontend/job/CandidateCard";
import { useGetJobByIdQuery } from "@/services/job";
import { useGetCountriesQuery } from "@/services/common";
import {
  useCreateInvitationMutation,
  useDeleteInitationMutation,
  useGetInvitationsQuery,
  useUpdateInitationStatusMutation,
} from "@/services/invitation";
import { Invitation } from "@/types/invitation";
import { InvitationStatus } from "@/utils/constant";

interface FormInputs {
  first_name: string;
  last_name: string;
  email: string;
  phone_code: SelectDataProps;
  phone_number: string;
}

const JobInvitePage = () => {
  const pathname = usePathname();
  const params = useParams<{ job_id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const search = searchParams.get("search");
  const status = searchParams.get("status");
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<FormInputs>();

  const statusId =
    status && status in InvitationStatus
      ? InvitationStatus[status as keyof typeof InvitationStatus]
      : 1;

  const { data: phoneCodeList } = useGetCountriesQuery();
  const {
    data: jobData,
    refetch,
    isLoading: isJobDataLoading,
  } = useGetJobByIdQuery(params?.job_id);

  const {
    data: invitationList,
    refetch: refetchInvitations,
    isLoading: isInvitationListoading,
  } = useGetInvitationsQuery({ job_id: params?.job_id, status: statusId });

  const [createInvitation, { isLoading: isCreateInvitationLoading }] =
    useCreateInvitationMutation();
  const [deleteInvitation, { isLoading: isDeleteInvitationLoading }] =
    useDeleteInitationMutation();
  const [
    updateInvitationStatus,
    { isLoading: isUpdateInvitationStatusLoading },
  ] = useUpdateInitationStatusMutation();

  const searchRef = useRef<HTMLInputElement>(null);
  const [searchText, setSearchText] = useState<string>("");
  const [searchError, setSearchError] = useState<boolean>(false);
  const [tabValue, setTabValue] = useState<string>("invited");

  const [isStatusModalOpen, setIsStatusModalOpen] = useState<string>("");
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [isDeleteLoading, setIsDeleteLoading] = useState<boolean>(false);
  const [selectedCandidate, setSelectedCandidate] = useState<Invitation | null>(
    null,
  );

  const deleteModalOpen = (candidate: Invitation) => {
    setIsDeleteModalOpen(true);
    setSelectedCandidate(candidate);
  };
  const deleteModalClose = () => {
    setIsDeleteModalOpen(false);
    setSelectedCandidate(null);
  };

  const statusModalOpen = (type: string, candidate: Invitation) => {
    setIsStatusModalOpen(type);
    setSelectedCandidate(candidate);
  };
  const statusModalClose = () => {
    setIsStatusModalOpen("");
    setSelectedCandidate(null);
  };

  const tabValueChange = (val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("status", val);
    const url = `${pathname}?${params.toString()}`;
    // setTabValue(val);
    router.push(url);
  };

  const onSubmit: SubmitHandler<FormInputs> = async (data) => {
    try {
      if (!jobData?.data?.id) {
        toast.error("Job id is missing");
        return;
      }
      const body = {
        ...data,
        job_id: jobData?.data?.id,
        phone_code: Number(data?.phone_code?.value),
      };
      const res = await createInvitation(body).unwrap();

      if (res?.success) {
        reset({
          first_name: "",
          last_name: "",
          email: "",
          phone_code: { value: "", label: "" },
          phone_number: "",
        });
        refetchInvitations();
        toast.success(res?.message);
      } else {
        throw new Error(res?.message);
      }
    } catch (err: any) {
      console.log(err);
      toast.error(
        err?.data?.message || err?.message || err || "Something went wrong!",
      );
    }
  };

  const searchSubmit = () => {
    if (!searchText) {
      setSearchError(true);
      if (searchRef.current) {
        searchRef.current.focus();
      }
      return;
    }
    const currentParams = new URLSearchParams(searchParams.toString());
    currentParams.set("search", searchText);
    router.replace(`?${currentParams.toString()}`);
  };

  const clearSearch = () => {
    setSearchError(false);
    setSearchText("");
    const currentParams = new URLSearchParams(searchParams.toString());
    currentParams.delete("search");
    router.replace(`?${currentParams.toString()}`);
  };

  const deleteInvitationFunction = async () => {
    try {
      if (!selectedCandidate?.id) {
        toast.success("ID not found");
        return;
      }
      const res = await deleteInvitation(selectedCandidate?.id).unwrap();
      if (res?.success) {
        refetchInvitations();
        deleteModalClose();
        toast.success(res?.message);
      } else {
        throw new Error(res?.message);
      }
    } catch (err: any) {
      console.log(err);
      toast.error(
        err?.data?.message || err?.message || err || "Something went wrong!",
      );
    }
  };

  const changeStatus = async () => {
    try {
      if (!selectedCandidate?.id) {
        toast.error("Invitation id is required");
        return;
      }
      const data = {
        id: selectedCandidate?.id,
        data: {
          status:
            isStatusModalOpen === "evaluate"
              ? 2
              : isStatusModalOpen === "shortlisted"
                ? 3
                : isStatusModalOpen === "discarded"
                  ? 4
                  : 0,
        },
      };
      const res = await updateInvitationStatus(data).unwrap();
      if (res?.success) {
        refetchInvitations();
        statusModalClose();
        toast.success(res?.message);
      } else {
        throw new Error(res?.message);
      }
    } catch (err: any) {
      toast.error(
        err?.data?.message || err?.message || err || "Something went wrong!",
      );
    }
  };

  useEffect(() => {
    if (search) {
      setSearchText(!!search ? search : "");
    }
    if (status) {
      setTabValue(!!status ? status : "invited");
    }
  }, [search, status]);

  return (
    <>
      <section className="py-5 lg:py-6 bg-gray-50 min-h-[80vh]">
        <div className="container">
          <h1 className="mb-5 flex items-center gap-2">
            <span>{jobData?.data?.title}</span>
            <Button variant={"outline"} className="" asChild>
              <Link href={`/company/job/${params?.job_id}/edit`}>
                <FaPen className="size-2" /> Edit
              </Link>
            </Button>
          </h1>

          <div>
            <Tabs value={tabValue} onValueChange={tabValueChange} className="">
              <div className="flex flex-col gap-4 mb-5 lg:flex-row lg:mb-6 justify-between">
                <div className="">
                  <TabsList className="w-full grow bg-white border rounded-md h-auto p-0 justify-start overflow-auto">
                    <TabsTrigger
                      value="invited"
                      className="py-2 h-11 px-6 sm:px-10 border-b-2 bg-transparent border-transparent rounded-none data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none"
                    >
                      Invited ({invitationList?.data?.invitedCount || 0})
                    </TabsTrigger>
                    <TabsTrigger
                      value="evaluate"
                      className="py-2 h-11 px-6 sm:px-10 border-b-2 bg-transparent border-transparent rounded-none data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none"
                    >
                      To evaluate ({invitationList?.data?.toEvaluateCount || 0})
                    </TabsTrigger>
                    <TabsTrigger
                      value="shortlisted"
                      className="py-2 h-11 px-6 sm:px-10 border-b-2 bg-transparent border-transparent rounded-none data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none"
                    >
                      Shortlisted ({invitationList?.data?.shortlistedCount || 0}
                      )
                    </TabsTrigger>
                    <TabsTrigger
                      value="discarded"
                      className="py-2 h-11 px-6 sm:px-10 border-b-2 bg-transparent border-transparent rounded-none data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none"
                    >
                      Discarded ({invitationList?.data?.discardedCount || 0})
                    </TabsTrigger>
                  </TabsList>
                </div>
                <div>
                  <div className="">
                    <div className="flex bg-white rounded-md grow">
                      <div className="relative grow">
                        <Input
                          ref={searchRef}
                          type="text"
                          className="rounded-r-none md:min-w-60 h-11.5"
                          placeholder="Search candidate"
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
                          onClick={searchSubmit}
                          type="button"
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
                  </div>
                </div>
              </div>
              {!isInvitationListoading ? (
                <>
                  <TabsContent value="invited">
                    <div className="bg-white p-3 md:p-6 border rounded-md">
                      <h5 className="font-semibold mb-4 md:mb-6">
                        Candidate Information
                      </h5>
                      {jobData?.data?.job_questions &&
                      jobData?.data?.job_questions?.length > 0 ? (
                        <form onSubmit={handleSubmit(onSubmit)}>
                          <div className="flex flex-wrap -m-2">
                            <div className="w-full sm:w-1/2 md:w-1/3 2xl:w-2/12 p-2">
                              <Label>
                                First Name{" "}
                                <span className="text-destructive">*</span>
                              </Label>
                              <Input
                                type="text"
                                {...register("first_name", {
                                  required: "First name is required",
                                })}
                              />
                              {errors?.first_name && (
                                <div className="form-error">
                                  {errors?.first_name?.message}
                                </div>
                              )}
                            </div>
                            <div className="w-full sm:w-1/2 md:w-1/3  2xl:w-2/12 p-2">
                              <Label>
                                Last Name{" "}
                                <span className="text-destructive">*</span>
                              </Label>
                              <Input
                                type="text"
                                {...register("last_name", {
                                  required: "Last name is required",
                                })}
                              />
                              {errors?.last_name && (
                                <div className="form-error">
                                  {errors?.last_name?.message}
                                </div>
                              )}
                            </div>
                            <div className="w-full md:w-1/3  2xl:w-auto 2xl:grow p-2">
                              <Label>
                                Email{" "}
                                <span className="text-destructive">*</span>
                              </Label>
                              <Input
                                type="email"
                                {...register("email", {
                                  required: "Email is required",
                                })}
                              />
                              {errors?.email && (
                                <div className="form-error">
                                  {errors?.email?.message}
                                </div>
                              )}
                            </div>
                            <div className="w-full sm:w-1/2 md:w-1/3 2xl:w-2/12 p-2">
                              <Label>
                                Phone Code{" "}
                                <span className="text-destructive">*</span>
                              </Label>
                              <Controller
                                control={control}
                                name="phone_code"
                                rules={{ required: "Phone code is required" }}
                                render={({ field }) => (
                                  <ReactSelect
                                    {...field}
                                    options={phoneCodeList}
                                    placeholder="Select Phone Code"
                                    instanceId="phone_code"
                                  />
                                )}
                              />
                              {errors.phone_code &&
                                typeof errors.phone_code.message ===
                                  "string" && (
                                  <div className="form-error">
                                    {errors.phone_code.message}
                                  </div>
                                )}
                            </div>
                            <div className="w-full sm:w-1/2 md:w-1/3  2xl:w-2/12 p-2">
                              <Label>
                                Phone Number{" "}
                                <span className="text-destructive">*</span>
                              </Label>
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
                            <div className="w-full md:w-1/3 xl:w-3/12  2xl:w-auto p-2">
                              <div className="h-5.5 hidden md:block"></div>
                              <Button
                                size={"lg"}
                                type="submit"
                                disabled={isCreateInvitationLoading}
                              >
                                {isCreateInvitationLoading
                                  ? "Inviting..."
                                  : "Invite candidate"}
                              </Button>
                            </div>
                          </div>
                        </form>
                      ) : (
                        <div className="bg-warning_light border rounded p-4 italic">
                          To invite the candidate, Please add the interview
                          questions first.{" "}
                          <Link
                            href={`/company/job/${jobData?.data?.uniqueID}/edit`}
                            className="text-primary font-bold hover:underline"
                          >
                            Click here
                          </Link>{" "}
                          to add the questions.
                        </div>
                      )}
                    </div>
                    {!!invitationList?.data?.invitations &&
                    invitationList?.data?.invitations?.length > 0 ? (
                      <div className="flex flex-col gap-4 mt-4">
                        {invitationList?.data?.invitations?.map(
                          (item, index: number) => (
                            <CandidateInvitedCard
                              item={item}
                              key={index}
                              type="invited"
                              deleteModalOpen={deleteModalOpen}
                              isDeleteLoading={isDeleteLoading}
                            />
                          ),
                        )}
                      </div>
                    ) : (
                      <NotFound title="No Invitations sent yet." />
                    )}
                  </TabsContent>
                  <TabsContent value="evaluate">
                    {!!invitationList?.data?.invitations &&
                    invitationList?.data?.invitations?.length > 0 ? (
                      <div className="flex flex-col gap-4 mt-4">
                        {invitationList?.data?.invitations?.map(
                          (item, index: number) => (
                            <CandidateCard
                              item={item}
                              key={index}
                              params={params}
                              type="evaluate"
                              statusModalOpen={statusModalOpen}
                            />
                          ),
                        )}
                      </div>
                    ) : (
                      <NotFound />
                    )}
                  </TabsContent>
                  <TabsContent value="shortlisted">
                    {!!invitationList?.data?.invitations &&
                    invitationList?.data?.invitations?.length > 0 ? (
                      <div className="flex flex-col gap-4 mt-4">
                        {invitationList?.data?.invitations?.map(
                          (item, index: number) => (
                            <CandidateCard
                              item={item}
                              key={index}
                              params={params}
                              type="shortlisted"
                              statusModalOpen={statusModalOpen}
                            />
                          ),
                        )}
                      </div>
                    ) : (
                      <NotFound />
                    )}
                  </TabsContent>
                  <TabsContent value="discarded">
                    {!!invitationList?.data?.invitations &&
                    invitationList?.data?.invitations?.length > 0 ? (
                      <div className="flex flex-col gap-4 mt-4">
                        {invitationList?.data?.invitations?.map(
                          (item, index: number) => (
                            <CandidateCard
                              item={item}
                              key={index}
                              params={params}
                              type="discarded"
                              statusModalOpen={statusModalOpen}
                            />
                          ),
                        )}
                      </div>
                    ) : (
                      <NotFound />
                    )}
                  </TabsContent>
                </>
              ) : (
                <Loader />
              )}
            </Tabs>
          </div>
        </div>
      </section>

      <Dialog open={isDeleteModalOpen} onOpenChange={deleteModalClose}>
        <DialogContent
          className="sm:max-w-125"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>Delete Invitation</DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to delete this invitation?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="flex gap-3">
              <Button
                type="button"
                disabled={isDeleteInvitationLoading}
                onClick={deleteInvitationFunction}
              >
                {isDeleteInvitationLoading ? "Deleting..." : "Delete"}
              </Button>
              <Button
                variant={"outline"}
                type="button"
                onClick={deleteModalClose}
              >
                Close
              </Button>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>

      <Dialog open={!!isStatusModalOpen} onOpenChange={statusModalClose}>
        <DialogContent
          className="sm:max-w-125"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {isStatusModalOpen === "evaluate"
                ? "To Evaluate"
                : isStatusModalOpen === "shortlisted"
                  ? "Shortlist"
                  : isStatusModalOpen === "discarded"
                    ? "Discard"
                    : ""}{" "}
              Candidate
            </DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to{" "}
              {isStatusModalOpen === "evaluate"
                ? "evaluate"
                : isStatusModalOpen === "shortlisted"
                  ? "shortlist"
                  : isStatusModalOpen === "discarded"
                    ? "discard"
                    : ""}{" "}
              this candidate?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="mb-4 border p-3 rounded-lg bg-gray-50">
              <h6 className="font-semibold text-base mb-0 md:mb-2 md:h6">
                {selectedCandidate?.first_name} {selectedCandidate?.last_name}
              </h6>
              <div>{selectedCandidate?.email}</div>
            </div>
            <div className="flex gap-3">
              <Button
                type="button"
                disabled={isUpdateInvitationStatusLoading}
                onClick={changeStatus}
                variant={
                  isStatusModalOpen === "discarded" ? "destructive" : "default"
                }
              >
                {isStatusModalOpen === "evaluate" ? (
                  <>
                    {isUpdateInvitationStatusLoading
                      ? "Evaluating..."
                      : "Evaluate"}
                  </>
                ) : isStatusModalOpen === "shortlisted" ? (
                  <>
                    {isUpdateInvitationStatusLoading
                      ? "Shortlisting..."
                      : "Shortlist"}
                  </>
                ) : isStatusModalOpen === "discarded" ? (
                  <>
                    {isUpdateInvitationStatusLoading
                      ? "Discarding..."
                      : "Discard"}
                  </>
                ) : (
                  <>
                    {isUpdateInvitationStatusLoading ? "Updating..." : "Update"}
                  </>
                )}
              </Button>
              <Button
                variant={"outline"}
                type="button"
                onClick={statusModalClose}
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

export default JobInvitePage;
