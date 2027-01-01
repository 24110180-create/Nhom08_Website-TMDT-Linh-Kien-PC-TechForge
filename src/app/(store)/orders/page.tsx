import { Suspense } from "react";
import { OrdersClient } from "@/components/store/orders-client";

type OrdersPageProps = {
  searchParams: Promise<{ created?: string; code?: string }>;
};

async function OrdersContent({ searchParams }: OrdersPageProps) {
  const params = await searchParams;
  const createdCode = params.created ?? params.code;
  return <OrdersClient createdCode={createdCode} />;
}

export default function OrdersPage(props: OrdersPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1600px] px-3 py-8 sm:px-5 lg:px-6">
          Đang tải lịch sử đơn hàng...
        </div>
      }
    >
      <OrdersContent searchParams={props.searchParams} />
    </Suspense>
  );
}