import Image from "next/image";
import React from "react";
interface NotFoundProps {
  title?: string;
}
const NotFound: React.FC<NotFoundProps> = ({ title = "Data not found" }) => {
  return (
    <div className="text-center">
      <div>
        <Image
          src="/images/not-found.png"
          alt="Not Found"
          width={200}
          height={200}
          className="mx-auto max-w-full"
        />
      </div>
      <div className="h6">{title}</div>
    </div>
  );
};

export default NotFound;
