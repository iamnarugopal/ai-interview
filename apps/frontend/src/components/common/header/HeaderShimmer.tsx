const HeaderShimmer = () => {
  return (
    <div className="w-full rounded-md py-4">
      <div className="container">
        <div className="flex justify-between animate-pulse items-center">
          <div className="w-50 h-12 lg:w-63.75 lg:h-15 rounded-xl bg-gray-200"></div>
          <div className="flex gap-3 items-center">
            <div className="h-8 w-34 rounded-full bg-gray-200 hidden lg:block"></div>
            <div className="h-8 w-34 rounded-full bg-gray-200 hidden lg:block"></div>
            <div className="h-8 w-34 rounded-full bg-gray-200 hidden lg:block"></div>
            <div className="size-12 rounded-full bg-gray-200"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeaderShimmer;
