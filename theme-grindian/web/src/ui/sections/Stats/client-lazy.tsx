"use client";

import dynamic from "next/dynamic";

export const StatValue = dynamic(() =>
  import("./client").then((module) => module.StatValue),
);
