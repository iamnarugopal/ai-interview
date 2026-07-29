"use client";

import React, { MouseEvent, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button, ButtonProps } from "@/components/ui/button";
import { handleFormDirty, isFormDirty } from "@/store/reducers/common";
import { useDispatch, useSelector } from "react-redux";
import DataLostWarningModal from "./DataLostWarningModal";
import { AppDispatch } from "@/store/store";

interface NavigationButtonProps extends ButtonProps {
  href?: string;
  children: React.ReactNode;
  clickFunction?: (event: MouseEvent<HTMLButtonElement>) => void;
}

const NavigationButton: React.FC<NavigationButtonProps> = ({
  href,
  clickFunction,
  children,
  ...props
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const pathname = usePathname();
  const router = useRouter();
  const isFormDirtyState = useSelector(isFormDirty);
  const [isWarningModalOpen, setIsWarningModalOpen] = useState<boolean>(false);

  const warningModalOpen = () => {
    setIsWarningModalOpen(true);
  };

  const warningModalClose = () => {
    setIsWarningModalOpen(false);
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isFormDirtyState) {
      event.preventDefault();
      warningModalOpen();
    } else {
      if (clickFunction) {
        clickFunction(event);
      } else if (href) {
        if (href === pathname) {
          router.replace(href);
        } else {
          router.push(href);
        }
      }
      if (props.onClick) {
        props.onClick(event);
      }
    }
  };

  const handleContinue = (event: MouseEvent<HTMLButtonElement>) => {
    dispatch(handleFormDirty(false));
    if (clickFunction) {
      clickFunction(event);
    } else if (href) {
      if (href === pathname) {
        router.replace(href);
      } else {
        router.push(href);
      }
    }
    warningModalClose();
    if (props.onClick) {
      props.onClick(event);
    }
  };

  return (
    <>
      <Button {...props} onClick={handleClick}>
        {children}
      </Button>
      <DataLostWarningModal
        open={isWarningModalOpen}
        onOpenChange={warningModalClose}
        onContinue={handleContinue}
      />
    </>
  );
};

export default NavigationButton;
