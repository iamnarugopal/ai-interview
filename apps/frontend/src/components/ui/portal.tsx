"use client";
import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";

const Portal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mounted, setMounted] = useState(false);
  // const [portalNode, setPortalNode] = useState<HTMLElement | null>(null);

  // useEffect(() => {
  //   const node = document.getElementById("portal-root");
  //   if (node) {
  //     setPortalNode(node);
  //   }
  // }, []);
  useEffect(() => {
    setMounted(true);
  }, []);

  // if (!portalNode) return null;
  if (!mounted) return null;

  return ReactDOM.createPortal(children, document.body);
};

export default Portal;
