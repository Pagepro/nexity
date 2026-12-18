"use client";

import dynamic from "next/dynamic";

export const IndustryTrends = dynamic(() =>
  import("./client").then((module) => module.IndustryTrends),
);
