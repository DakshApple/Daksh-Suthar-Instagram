async function Form({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <main className="min-h-screen grid place-items-center bg-[#3d2b1f] p-6">
      <form action="/api/login" method="post" className="w-full max-w-sm rounded-2xl bg-[#efe6d8] p-6 space-y-4">
        <h1 className="text-2xl font-extrabold text-[#3d2b1f]">Frame One</h1>
        <label className="block text-sm font-medium text-[#3d2b1f]" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required autoFocus className="w-full rounded-lg border border-[#3d2b1f]/30 bg-white px-3 py-3 text-base" />
        {e && <p role="alert" className="text-sm text-red-700">Wrong password.</p>}
        <button className="w-full rounded-lg bg-[#3d2b1f] py-3 font-semibold text-[#efe6d8]">Open</button>
      </form>
    </main>
  );
}

import { Suspense } from "react";
export default function Login(props: { searchParams: Promise<{ e?: string }> }) { return <Suspense><Form {...props} /></Suspense>; }
