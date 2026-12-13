import React from "react";

const Background = () => {
  return (
    <>
      {/* Subtle architectural grid */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.035)_1px,transparent_1px)] bg-size-[4.5rem_4.5rem] mask-[radial-gradient(ellipse_90%_70%_at_50%_0%,#000_60%,transparent_100%)] dark:bg-[linear-gradient(to_right,rgba(148,163,184,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.05)_1px,transparent_1px)]" />
      </div>

      {/* Ambient radial lighting for light & dark mode */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[34rem] w-[62rem] -translate-x-1/2 rounded-full bg-linear-to-tr from-cyan-400/20 via-blue-500/20 to-indigo-400/15 blur-[130px] dark:from-cyan-500/15 dark:via-blue-600/20 dark:to-indigo-600/15" />

        <div className="absolute top-[14%] -left-32 h-96 w-96 rounded-full bg-teal-400/20 blur-[130px] dark:bg-teal-500/12" />
        <div className="absolute top-[28%] -right-32 h-[28rem] w-[28rem] rounded-full bg-blue-400/20 blur-[140px] dark:bg-blue-600/15" />
        <div className="absolute top-[52%] -left-28 h-96 w-96 rounded-full bg-sky-400/20 blur-[130px] dark:bg-cyan-500/10" />
        <div className="absolute top-[74%] -right-28 h-96 w-96 rounded-full bg-indigo-400/15 blur-[140px] dark:bg-indigo-600/12" />
      </div>
    </>
  );
};

export default Background;
