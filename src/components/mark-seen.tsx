"use client";

import { useEffect } from "react";
import { markFollowingSeen } from "@/lib/actions";

export function MarkSeen() {
  useEffect(() => void markFollowingSeen(), []);
  return null;
}
