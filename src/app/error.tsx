"use client";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main role="alert" className="mx-auto max-w-md space-y-3 p-6 text-center"><h1 className="text-xl font-bold">Something went wrong</h1><Button onClick={reset}>Try again</Button></main>;
}
