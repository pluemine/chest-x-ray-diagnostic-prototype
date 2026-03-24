"use client";

import React, { Fragment, type ReactNode } from "react";

type ProviderProps = { children: ReactNode };

export function Providers({ children }: ProviderProps) {
  return <Fragment>{children}</Fragment>;
}
