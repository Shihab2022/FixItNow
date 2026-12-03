import React from "react";

const Background = () => {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute top-0 right-0 left-0 h-px" />
        <div className="absolute -top-50 left-1/2 h-100 w-200 -translate-x-1/2 rounded-full blur-[120px]" />
        <div className="absolute bottom-12 left-10 h-72 w-72 rounded-full blur-[80px]" />
        <div className="absolute right-10 bottom-20 h-80 w-80 rounded-full" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f29370b_1px,transparent_1px),linear-gradient(to_bottom,#1f29370b_1px,transparent_1px)] bg-size-[4rem_4rem] dark:bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)]" />
      </div>
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="bg-linear-to-tr absolute -top-32 left-1/2 h-87.5 w-150 -translate-x-1/2 rounded-full from-teal-300/15 via-sky-300/20 to-indigo-300/15 blur-[130px] sm:w-225 dark:from-teal-500/10 dark:via-sky-500/15 dark:to-indigo-500/10" />

        <div className="absolute top-[2%] -left-24 h-100 w-100 rounded-full bg-teal-500/30 blur-[130px] dark:bg-teal-500/15" />

        <div className="absolute top-[12%] -right-24 h-105 w-105 rounded-full bg-sky-500/30 blur-[140px] dark:bg-sky-500/15" />

        <div className="absolute top-[25%] -left-24 h-100 w-100 rounded-full bg-cyan-500/30 blur-[130px] dark:bg-cyan-500/15" />

        <div className="absolute top-[38%] -right-24 h-112.5 w-112.5 rounded-full bg-blue-500/30 blur-[140px] dark:bg-blue-500/15" />

        <div className="absolute top-[50%] -left-24 h-100 w-100 rounded-full bg-teal-500/30 blur-[130px] dark:bg-teal-500/15" />

        <div className="absolute top-[63%] -right-24 h-105 w-105 rounded-full bg-sky-500/30 blur-[140px] dark:bg-sky-500/15" />

        <div className="absolute top-[76%] -left-24 h-100 w-100 rounded-full bg-cyan-500/30 blur-[130px] dark:bg-cyan-500/15" />

        <div className="absolute top-[88%] -right-24 h-100 w-100 rounded-full bg-teal-500/30 blur-[130px] dark:bg-teal-500/15" />
      </div>
    </>
  );
};

export default Background;
