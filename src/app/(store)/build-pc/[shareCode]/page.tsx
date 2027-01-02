import { Suspense } from "react";
import { redirect } from "next/navigation";

async function RedirectInner({ params }: { params: Promise<{ shareCode: string }> }) {
  const { shareCode } = await params;
  redirect(`/build-pc?share=${encodeURIComponent(shareCode)}`);
  return null;
}

export default function SharedBuildRedirectPage({
  params,
}: {
  params: Promise<{ shareCode: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#475569]">Đang mở cấu hình chia sẻ...</div>}>
      <RedirectInner params={params} />
    </Suspense>
  );
}
