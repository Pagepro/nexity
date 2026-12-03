"use client";

import dynamic from "next/dynamic";

export const HeroParallax = dynamic(() =>
  import("./client").then((module) => module.HeroParallax),
);
