import React from "react";

interface CountdownTimerProps {
  count: number;
  isOverlay?: boolean;
}

const CountdownTimer: React.FC<CountdownTimerProps> = ({
  count,
  isOverlay = false,
}) => {
  return (
    <div
      className={`text-2xl font-bold ${
        isOverlay
          ? "absolute top-0 left-0 w-full h-full bg-black/70 text-white grid place-items-center"
          : "inline"
      }`}
    >
      {count}
    </div>
  );
};

export default CountdownTimer;
