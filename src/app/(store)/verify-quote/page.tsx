import { Suspense } from "react";
import { redirect } from "next/navigation";

async function RedirectInner({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const code = typeof sp.code === "string" ? sp.code : "";
  redirect(code ? `/verify-document?code=${encodeURIComponent(code)}` : "/verify-document");
  return null;
}

export default function VerifyQuoteRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#475569]">Đang chuyển tới trang xác thực...</div>}>
      <RedirectInner searchParams={searchParams} />
    </Suspense>
  );
}
