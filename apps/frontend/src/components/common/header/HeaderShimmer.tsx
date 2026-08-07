const HeaderShimmer = () => {
  return (
    <div className="w-full border-b border-white/8 bg-[#0b1218] py-4">
      <div className="container">
        <div className="flex animate-pulse items-center justify-between">
          <div className="h-10 w-40 rounded-md bg-white/8 lg:h-12 lg:w-52" />
          <div className="flex items-center gap-3">
            <div className="hidden h-8 w-20 rounded-md bg-white/8 lg:block" />
            <div className="hidden h-8 w-28 rounded-md bg-white/8 lg:block" />
            <div className="hidden h-8 w-28 rounded-md bg-white/8 lg:block" />
            <div className="size-9 rounded-full bg-white/8" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeaderShimmer;
