import Link from "next/link";

export default function NotFound() {
  return <main className="p-6 text-center"><h1 className="text-xl font-bold">Page not found</h1><Link className="underline" href="/">Go home</Link></main>;
}
