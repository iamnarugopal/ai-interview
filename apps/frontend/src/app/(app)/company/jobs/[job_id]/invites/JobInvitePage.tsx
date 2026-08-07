"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FaPen, FaPlus, FaSearch, FaTimes } from "react-icons/fa";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  useSearchParams,
  useRouter,
  usePathname,
  useParams,
} from "next/navigation";
import { toast } from "react-toastify";
import Loader from "@/components/ui/loader";
import CandidateCard, {
  type CandidateStatusAction,
} from "@/components/templates/frontend/job/CandidateCard";
import InviteCandidateForm, {
  type InviteCandidateFormValues,
} from "@/components/templates/frontend/job/InviteCandidateForm";
import { useGetJobByIdQuery } from "@/services/job";
import {
  useCreateInvitationMutation,
  useDeleteInitationMutation,
  useGetInvitationsQuery,
  useUpdateInitationStatusMutation,
} from "@/services/invitation";
import { Invitation } from "@/types/invitation";

type InviteTab = "invited" | "ready_for_review" | "shortlisted" | "closed";

const STATUS_MAP = {
  invited: "1,2",
  ready_for_review: "3",
  shortlisted: "4",
  closed: "5,6,7",
} as const;

const TABS: Array<{ value: InviteTab; label: string }> = [
  { value: "invited", label: "Invited" },
  { value: "ready_for_review", label: "Ready for Review" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "closed", label: "Closed" },
];

const JobInvitePage = () => {
  const pathname = usePathname();
  const params = useParams<{ job_id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const search = searchParams.get("search");
  const status = searchParams.get("status");

  const tabValue: InviteTab =
    status && status in STATUS_MAP ? (status as InviteTab) : "invited";
  const statusId = STATUS_MAP[tabValue];

  const { data: jobData } = useGetJobByIdQuery(params?.job_id);

  const {
    data: invitationList,
    refetch: refetchInvitations,
    isLoading: isInvitationListLoading,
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
  const [searchText, setSearchText] = useState("");
  const [isInviteFormOpen, setIsInviteFormOpen] = useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState("");
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<Invitation | null>(
    null,
  );
  const [inviteFormKey, setInviteFormKey] = useState(0);

  const invitations = invitationList?.data?.invitations ?? [];
  const counts = {
    invited: invitationList?.data?.invitedCount || 0,
    ready_for_review: invitationList?.data?.readyForReviewCount || 0,
    shortlisted: invitationList?.data?.shortlistedCount || 0,
    closed: invitationList?.data?.closedCount || 0,
  };
  const hasInvitedCandidates = counts.invited > 0;
  const showInviteForm = !hasInvitedCandidates || isInviteFormOpen;

  const filteredInvitations = (() => {
    const query = (search || "").trim().toLowerCase();
    if (!query) return invitations;
    return invitations.filter((item) => {
      const haystack = [
        item.first_name,
        item.last_name,
        item.email,
        item.phone_number,
        item.country_dial,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  })();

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

  const handleStatusAction = (
    type: CandidateStatusAction,
    candidate: Invitation,
  ) => {
    if (type === "cancelled") {
      deleteModalOpen(candidate);
      return;
    }
    statusModalOpen(type, candidate);
  };

  const tabValueChange = (val: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("status", val);
    router.push(`${pathname}?${next.toString()}`);
  };

  const onInviteSubmit = async (data: InviteCandidateFormValues) => {
    try {
      if (!jobData?.data?.id) {
        toast.error("Job id is missing");
        return;
      }

      const res = await createInvitation({
        job_id: jobData.data.id,
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        phone_code: Number(data.phone_code?.value),
        phone_number: data.phone_number,
      }).unwrap();

      if (res?.success) {
        setInviteFormKey((key) => key + 1);
        setIsInviteFormOpen(false);
        refetchInvitations();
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

  const deleteInvitationFunction = async () => {
    try {
      if (!selectedCandidate?.id) {
        toast.error("ID not found");
        return;
      }
      const res = await deleteInvitation(selectedCandidate.id).unwrap();
      if (res?.success) {
        refetchInvitations();
        deleteModalClose();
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
      const data = {
        id: selectedCandidate.id,
        data: {
          status:
            isStatusModalOpen === "ready_for_review"
              ? 3
              : isStatusModalOpen === "shortlisted"
                ? 4
                : isStatusModalOpen === "rejected"
                  ? 5
                  : 0,
        },
      };
      const res = await updateInvitationStatus(data).unwrap();
      if (res?.success) {
        refetchInvitations();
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
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <h1 className="mb-0">{jobData?.data?.title || "Job invites"}</h1>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/company/jobs/${params?.job_id}/edit`}>
                    <FaPen className="size-3" /> Edit
                  </Link>
                </Button>
              </div>
              <p className="text-sm text-slate-400">
                Invite candidates, track interview status, and take action.
              </p>
            </div>
            <p className="font-mono text-xs tracking-[0.18em] text-slate-500 uppercase">
              {filteredInvitations.length} shown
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
                        ref={searchRef}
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

                {tabValue === "invited" && hasInvitedCandidates && (
                  <Button
                    type="button"
                    variant={isInviteFormOpen ? "outline" : "default"}
                    className="h-11.5 shrink-0"
                    onClick={() => setIsInviteFormOpen((open) => !open)}
                  >
                    {isInviteFormOpen ? (
                      <>
                        <FaTimes /> Hide form
                      </>
                    ) : (
                      <>
                        <FaPlus /> Invite
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>

            {isInvitationListLoading ? (
              <Loader />
            ) : (
              <>
                <TabsContent value="invited" className="mt-0">
                  {showInviteForm && (
                    <div className="mb-4 rounded-xl border border-white/8 bg-[#111a22]/90 p-5 sm:p-6">
                      <div className="mb-4">
                        <h5 className="mb-1 text-base font-semibold text-slate-100">
                          Invite a candidate
                        </h5>
                        <p className="text-sm text-slate-500">
                          Enter email first. We&apos;ll autofill details if the
                          candidate already has an account.
                        </p>
                      </div>
                      <InviteCandidateForm
                        key={inviteFormKey}
                        layout="grid"
                        isSubmitting={isCreateInvitationLoading}
                        onSubmit={onInviteSubmit}
                      />
                    </div>
                  )}

                  {filteredInvitations.length === 0 ? (
                    showInviteForm ? null : <EmptyState />
                  ) : (
                    <div className="flex flex-col gap-3">
                      {filteredInvitations.map((item) => (
                        <CandidateCard
                          key={item.id}
                          item={item}
                          jobId={params?.job_id}
                          showInviteLink
                          isActionLoading={isDeleteInvitationLoading}
                          onCancel={deleteModalOpen}
                        />
                      ))}
                    </div>
                  )}
                </TabsContent>

                {(["ready_for_review", "shortlisted", "closed"] as const).map(
                  (tab) => (
                    <TabsContent key={tab} value={tab} className="mt-0">
                      {filteredInvitations.length === 0 ? (
                        <EmptyState />
                      ) : (
                        <div className="flex flex-col gap-3">
                          {filteredInvitations.map((item) => (
                            <CandidateCard
                              key={item.id}
                              item={item}
                              jobId={params?.job_id}
                              isActionLoading={
                                isUpdateInvitationStatusLoading
                              }
                              onStatusAction={handleStatusAction}
                            />
                          ))}
                        </div>
                      )}
                    </TabsContent>
                  ),
                )}
              </>
            )}
          </Tabs>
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
            <DialogTitle>Cancel Invitation</DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to cancel this invitation for{" "}
              {selectedCandidate?.first_name} {selectedCandidate?.last_name}?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="mb-4 rounded-lg border border-white/8 bg-white/3 p-3">
              <h6 className="mb-0 text-base font-semibold md:mb-2 md:h6">
                {selectedCandidate?.first_name} {selectedCandidate?.last_name}
              </h6>
              <div>{selectedCandidate?.email}</div>
            </div>
            <div className="flex gap-3">
              <Button
                type="button"
                variant="destructive"
                disabled={isDeleteInvitationLoading}
                onClick={deleteInvitationFunction}
              >
                {isDeleteInvitationLoading ? "Cancelling..." : "Cancel invite"}
              </Button>
              <Button
                variant="outline"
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
              {isStatusModalOpen === "ready_for_review"
                ? "Move To Review"
                : isStatusModalOpen === "shortlisted"
                  ? "Shortlist"
                  : isStatusModalOpen === "rejected"
                    ? "Reject"
                    : ""}{" "}
              Candidate
            </DialogTitle>
            <DialogDescription className="mt-2">
              Are you sure you want to{" "}
              {isStatusModalOpen === "ready_for_review"
                ? "move this candidate to review"
                : isStatusModalOpen === "shortlisted"
                  ? "shortlist"
                  : isStatusModalOpen === "rejected"
                    ? "reject"
                    : ""}{" "}
              this candidate?
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="mb-4 rounded-lg border border-white/8 bg-white/3 p-3">
              <h6 className="mb-0 text-base font-semibold md:mb-2 md:h6">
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
                  isStatusModalOpen === "rejected" ? "destructive" : "default"
                }
              >
                {isStatusModalOpen === "ready_for_review"
                  ? isUpdateInvitationStatusLoading
                    ? "Reviewing..."
                    : "Move To Review"
                  : isStatusModalOpen === "shortlisted"
                    ? isUpdateInvitationStatusLoading
                      ? "Shortlisting..."
                      : "Shortlist"
                    : isStatusModalOpen === "rejected"
                      ? isUpdateInvitationStatusLoading
                        ? "Rejecting..."
                        : "Reject"
                      : isUpdateInvitationStatusLoading
                        ? "Updating..."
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

const EmptyState = () => (
  <div className="rounded-xl border border-dashed border-white/10 bg-[#111a22]/70 px-6 py-16 text-center">
    <p className="mb-1 text-lg font-medium text-slate-200">
      No candidates found
    </p>
    <p className="text-sm text-slate-500">
      Try another status filter or clear your search.
    </p>
  </div>
);

export default JobInvitePage;
