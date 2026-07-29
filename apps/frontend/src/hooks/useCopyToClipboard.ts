import { useState } from "react";
import { toast } from "react-toastify";

const useCopyToClipboard = () => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied", {
        toastId: "copyToClipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
      setCopied(false);
    }
  };
  return { copied, copyToClipboard };
};

export default useCopyToClipboard;
