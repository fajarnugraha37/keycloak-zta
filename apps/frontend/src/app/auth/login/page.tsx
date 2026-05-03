"use client";

import { useEffect } from "react";

export default function AuthLoginPage() {
  useEffect(() => {
    window.location.href = "/auth/login";
  }, []);
  return null;
}
