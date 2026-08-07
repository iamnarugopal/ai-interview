"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Loader from "@/components/ui/loader";
import { FaPlus, FaSearch, FaTimes } from "react-icons/fa";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import {
  useCreateInvitationMutation,
  useGetCompanyCandidatesQuery,
  useUpdateInitationStatusMutation,
} from "@/services/invitation";
import { useGetJobsQuery } from "@/services/job";
import { Invitation } from "@/types/invitation";
import CandidateCard, {
  type CandidateStatusAction,
} from "@/components/templates/frontend/job/CandidateCard";
import InviteCandidateForm, {
  type InviteCandidateFormValues,
} from "@/components/templates/frontend/job/InviteCandidateForm";

type CandidateTab =
  | "all"
  | "invited"
  | "ready_for_review"
  | "shortlisted"
  | "closed";

const STATUS_LABELS: Record<number, string> = {
  1: "Invited",
  2: "Interview Started",
  3: "Interview Completed",
  4: "Shortlisted",
  5: "Rejected",
  6: "Expired",
  7: "Cancelled",
};

const STATUS_MAP = {
  all: "1,2,3,4,5,6,7",
  invited: "1,2",
  ready_for_review: "3",
  shortlisted: "4",
  closed: "5,6,7",
} as const;

const TABS: Array<{ value: CandidateTab; label: string }> = [
  { value: "all", label: "All" },
  { value: "invited", label: "Invited" },
  { value: "ready_for_review", label: "Ready for Review" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "closed", label: "Closed" },
];

type StatusModalType = CandidateStatusAction | "";

const CandidatesPage = () => {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const search = searchParams.get("search");
  const status = searchParams.get("status");

  const tabValue: CandidateTab =
    status && status in STATUS_MAP ? (status as CandidateTab) : "all";
  const statusId = STATUS_MAP[tabValue];

  const {
    data: candidatesData,
    isLoading,
    isFetching,
  } = useGetCompanyCandidatesQuery({ status: statusId });
  const { data: jobsData } = useGetJobsQuery({ status: "active" });
  const [createInvitation, { isLoading: isCreateInvitationLoading }] =
    useCreateInvitationMutation();
  const [updateInvitationStatus, { isLoading: isUpdatingStatus }] =
    useUpdateInitationStatusMutation();

  const [searchText, setSearchText] = useState("");
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteFormKey, setInviteFormKey] = useState(0);
  const [isStatusModalOpen, setIsStatusModalOpen] =
    useState<StatusModalType>("");
  const [selectedCandidate, setSelectedCandidate] = useState<Invitation | null>(
    null,
  );

  const invitations = candidatesData?.data?.invitations ?? [];
  const counts = {
    all: candidatesData?.data?.allCount || 0,
    invited: candidatesData?.data?.invitedCount || 0,
    ready_for_review: candidatesData?.data?.readyForReviewCount || 0,
    shortlisted: candidatesData?.data?.shortlistedCount || 0,
    closed: candidatesData?.data?.closedCount || 0,
  };

  const jobOptions = useMemo(() => {
    return (
      jobsData?.data?.jobs?.map(({ job }) => ({
        value: String(job.id),
        label: job.title,
      })) ?? []
    );
  }, [jobsData]);

  const filteredCandidates = useMemo(() => {
    const query = (search || "").trim().toLowerCase();
    if (!query) return invitations;
    return invitations.filter((item) => {
      const haystack = [
        item.first_name,
        item.last_name,
        item.email,
        item.phone_number,
        item.country_dial,
        item.job_title,
        STATUS_LABELS[item.status],
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [invitations, search]);

  const tabValueChange = (val: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (val === "all") {
      next.delete("status");
    } else {
      next.set("status", val);
    }
    const query = next.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  const searchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams.toString());
    if (searchText.trim()) {
      next.set("search", searchText.trim());
    } else {
      next.delete("search");
    }
    router.replace(`?${next.toString()}`);
  };

  const clearSearch = () => {
    setSearchText("");
    const next = new URLSearchParams(searchParams.toString());
    next.delete("search");
    router.replace(`?${next.toString()}`);
  };

  const inviteModalOpen = () => {
    setInviteFormKey((key) => key + 1);
    setIsInviteModalOpen(true);
  };

  const inviteModalClose = () => {
    setIsInviteModalOpen(false);
  };

  const statusModalOpen = (
    type: CandidateStatusAction,
    candidate: Invitation,
  ) => {
    setIsStatusModalOpen(type);
    setSelectedCandidate(candidate);
  };

  const statusModalClose = () => {
    setIsStatusModalOpen("");
    setSelectedCandidate(null);
  };

  const onInviteSubmit = async (data: InviteCandidateFormValues) => {
    try {
      if (!data.job?.value) {
        toast.error("Please select a job");
        return;
      }

      const res = await createInvitation({
        job_id: Number(data.job.value),
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        phone_code: Number(data.phone_code?.value),
        phone_number: data.phone_number,
      }).unwrap();

      if (res?.success) {
        inviteModalClose();
        toast.success(res.message);
      } else {
        throw new Error(res?.message);
      }
    } catch (err: any) {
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

      const nextStatus =
        isStatusModalOpen === "ready_for_review"
          ? 3
          : isStatusModalOpen === "shortlisted"
            ? 4
            : isStatusModalOpen === "rejected"
              ? 5
              : isStatusModalOpen === "cancelled"
                ? 7
                : 0;

      if (!nextStatus) {
        toast.error("Invalid status");
        return;
      }

      const res = await updateInvitationStatus({
        id: selectedCandidate.id,
        data: { status: nextStatus },
      }).unwrap();

      if (res?.success) {
        statusModalClose();
        toast.success(res.message);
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
    setSearchText(search || "");
  }, [search]);

  return (
    <>
      <section className="flex min-h-full flex-1 flex-col py-5 lg:py-6">
        <div className="container">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="mb-1">Candidates</h1>
              <p className="text-sm text-slate-400">
                Review applicants across all jobs, track status, and take
                action.
              </p>
            </div>
            <p className="font-mono text-xs tracking-[0.18em] text-slate-500 uppercase">
              {filteredCandidates.length} shown
            </p>
          </div>

          <Tabs value={tabValue} onValueChange={tabValueChange}>
            <div className="mb-7 flex flex-col justify-between gap-4 lg:flex-row">
              <TabsList className="h-auto w-full grow justify-start overflow-auto rounded-md border border-white/8 bg-[#111a22] p-0 lg:w-auto">
                {TABS.map((item) => (
                  <TabsTrigger
                    key={item.value}
                    value={item.value}
                    className="h-11 shrink-0 rounded-none border-b-2 border-transparent bg-transparent px-5 py-2 data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none sm:px-7"
                  >
                    {item.label} ({counts[item.value]})
                  </TabsTrigger>
                ))}
              </TabsList>

              <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-stretch lg:w-auto">
                <form onSubmit={searchSubmit} className="w-full lg:max-w-sm">
                  <div className="flex grow rounded-md border border-white/8 bg-[#111a22]">
                    <div className="relative grow">
                      <Input
                        type="text"
                        className="h-11.5 rounded-r-none md:min-w-60"
                        placeholder="Search candidates"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                      />
                    </div>
                    <div className="shrink-0">
                      {!!searchText && (
                        <Button
                          type="button"
                          variant="outline"
                          className="h-full rounded-none border-l-0"
                          onClick={clearSearch}
                        >
                          <FaTimes />
                        </Button>
                      )}
                      <Button
                        type="submit"
                        variant="outline"
                        className="h-full rounded-l-none border-l-0"
                      >
                        <FaSearch />
                      </Button>
                    </div>
                  </div>
                </form>

                <Button
                  type="button"
                  className="h-11.5 shrink-0"
                  onClick={inviteModalOpen}
                >
                  <FaPlus />
                  <span className="hidden sm:inline">Add candidate</span>
                </Button>
              </div>
            </div>

            {isLoading ? (
              <Loader />
            ) : (
              TABS.map((item) => (
                <TabsContent key={item.value} value={item.value} className="mt-0">
                  {filteredCandidates.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/10 bg-[#111a22]/70 px-6 py-16 text-center">
                      <p className="mb-1 text-lg font-medium text-slate-200">
                        No candidates found
                      </p>
                      <p className="mb-5 text-sm text-slate-500">
                        Try another status filter, clear your search, or invite
                        a candidate.
                      </p>
                      <Button type="button" onClick={inviteModalOpen}>
                        <FaPlus /> Add candidate
                      </Button>
                    </div>
                  ) : (
                    <div
                      className={`flex flex-col gap-3 transition-opacity ${
                        isFetching ? "opacity-60" : "opacity-100"
                      }`}
                    >
                      {filteredCandidates.map((candidate) => (
                        <CandidateCard
                          key={candidate.id}
                          item={candidate}
                          showJobTitle
                          isActionLoading={isUpdatingStatus}
                          onCancel={(item) =>
                            statusModalOpen("cancelled", item)
                          }
                          onStatusAction={statusModalOpen}
                        />
                      ))}
                    </div>
                  )}
                </TabsContent>
              ))
            )}
          </Tabs>
        </div>
      </section>

      <Dialog open={isInviteModalOpen} onOpenChange={inviteModalClose}>
        <DialogContent
          className="sm:max-w-150"
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>Add candidate</DialogTitle>
            <DialogDescription className="mt-2">
              Enter email first. We&apos;ll autofill details if the candidate
              already has an account.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <InviteCandidateForm
              key={inviteFormKey}
              showJobSelect
              jobOptions={jobOptions}
              isSubmitting={isCreateInvitationLoading}
              onCancel={inviteModalClose}
              onSubmit={onInviteSubmit}
            />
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
              {isStatusModalOpen === "ready_for_review"
                ? "Move To Review"
                : isStatusModalOpen === "shortlisted"
                  ? "Shortlist"
                  : isStatusModalOpen === "rejected"
                    ? "Reject"
                    : isStatusModalOpen === "cancelled"
                      ? "Cancel Invitation"
                      : ""}
            </DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to{" "}
              {isStatusModalOpen === "ready_for_review"
                ? "move this candidate to review"
                : isStatusModalOpen === "shortlisted"
                  ? "shortlist this candidate"
                  : isStatusModalOpen === "rejected"
                    ? "reject this candidate"
                    : isStatusModalOpen === "cancelled"
                      ? "cancel this invitation"
                      : "update this candidate"}
              ?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="mb-4 rounded-lg border border-white/8 bg-white/3 p-3">
              <h6 className="mb-0 text-base font-semibold md:mb-2 md:h6">
                {selectedCandidate?.first_name} {selectedCandidate?.last_name}
              </h6>
              <div>{selectedCandidate?.email}</div>
              {selectedCandidate?.job_title && (
                <div className="mt-1 text-sm text-slate-400">
                  {selectedCandidate.job_title}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <Button
                type="button"
                disabled={isUpdatingStatus}
                onClick={changeStatus}
                variant={
                  isStatusModalOpen === "rejected" ||
                  isStatusModalOpen === "cancelled"
                    ? "destructive"
                    : "default"
                }
              >
                {isUpdatingStatus
                  ? "Updating..."
                  : isStatusModalOpen === "ready_for_review"
                    ? "Move To Review"
                    : isStatusModalOpen === "shortlisted"
                      ? "Shortlist"
                      : isStatusModalOpen === "rejected"
                        ? "Reject"
                        : isStatusModalOpen === "cancelled"
                          ? "Cancel invite"
                          : "Update"}
              </Button>
              <Button
                variant="outline"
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

export default CandidatesPage;
