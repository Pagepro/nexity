"use client";

import dynamic from "next/dynamic";

export const BenchmarkTableClient = dynamic(() =>
  import("./client").then((module) => module.BenchmarkTableClient),
);
