"use client";
import React, { MouseEvent } from "react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "../ui/button";

interface DataLostWarningModalProps {
  open: boolean;
  onOpenChange: () => void;
  onContinue: (event: MouseEvent<HTMLButtonElement>) => void;
}

const DataLostWarningModal: React.FC<DataLostWarningModalProps> = ({
  open,
  onOpenChange,
  onContinue,
}) => {
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="sm:max-w-125"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Are you sure you want to leave?</DialogTitle>
            <DialogDescription className="mt-2">
              All unsaved data will be lost
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="flex gap-3">
              <Button onClick={onOpenChange} type="button" variant={"outline"}>
                Cancel
              </Button>
              <Button
                variant={"destructive"}
                type="button"
                onClick={onContinue}
              >
                Yes, continue
              </Button>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default DataLostWarningModal;
