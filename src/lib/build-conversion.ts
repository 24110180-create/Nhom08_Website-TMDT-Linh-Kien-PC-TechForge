export const BUILD_FUNNEL_STEPS = [
  { eventName: "build_pc_start", label: "Bắt đầu Build PC" },
  { eventName: "build_pc_complete", label: "Hoàn thành cấu hình" },
  { eventName: "add_to_cart", label: "Thêm vào giỏ hàng" },
  { eventName: "begin_checkout", label: "Bắt đầu thanh toán" },
  { eventName: "purchase", label: "Ghi nhận mua hàng" },
] as const;

export type BuildConversionEvent = {
  sessionId: string;
  eventName: string;
  createdAt: Date | string;
  metadata?: unknown;
};

function calculatePct(
  numerator: number,
  denominator: number,
): number {
  if (denominator <= 0) return 0;

  return Number(
    ((numerator / denominator) * 100).toFixed(2),
  );
}

export function analyzeBuildConversion(
  events: BuildConversionEvent[],
) {
  const sessions = new Map<string, BuildConversionEvent[]>();

  const validEvents = new Set<string>(
    BUILD_FUNNEL_STEPS.map((step) => step.eventName),
  );

  // Nhóm sự kiện theo Session ID
  for (const event of events) {
    if (!event.sessionId?.trim()) continue;
    if (!validEvents.has(event.eventName)) continue;

    const timestamp = new Date(event.createdAt).getTime();

    if (!Number.isFinite(timestamp)) continue;

    const sessionEvents = sessions.get(event.sessionId) ?? [];

    sessionEvents.push(event);

    sessions.set(event.sessionId, sessionEvents);
  }

  const counts = BUILD_FUNNEL_STEPS.map(() => 0);

  // Phân tích hành trình của từng phiên
  for (const sessionEvents of sessions.values()) {
    const sortedEvents = [...sessionEvents].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() -
        new Date(b.createdAt).getTime(),
    );

    let nextStep = 0;

    for (const event of sortedEvents) {
      if (nextStep >= BUILD_FUNNEL_STEPS.length) {
        break;
      }

      const expectedStep = BUILD_FUNNEL_STEPS[nextStep];

      if (event.eventName !== expectedStep.eventName) {
        continue;
      }

      // Loại bỏ hành vi thêm sản phẩm riêng lẻ
      // nếu nguồn sự kiện được xác định rõ.
      if (event.eventName === "add_to_cart") {
        const metadata =
          event.metadata &&
          typeof event.metadata === "object"
            ? (event.metadata as Record<string, unknown>)
            : null;

        const source = metadata?.source;

        if (
          typeof source === "string" &&
          source !== "build_pc_studio"
        ) {
          continue;
        }
      }

      counts[nextStep] += 1;
      nextStep += 1;
    }
  }

  const startedSessions = counts[0];
  const completedSessions = counts[1];
  const cartSessions = counts[2];
  const checkoutSessions = counts[3];
  const purchaseSessions = counts[4];

  const funnel = BUILD_FUNNEL_STEPS.map((step, index) => {
    const count = counts[index];

    const previousCount =
      index === 0 ? startedSessions : counts[index - 1];

    return {
      eventName: step.eventName,
      label: step.label,
      count,
      conversionPct: calculatePct(count, startedSessions),
      stepConversionPct: calculatePct(count, previousCount),
      dropOffCount: Math.max(0, previousCount - count),
      dropOffPct: calculatePct(
        Math.max(0, previousCount - count),
        previousCount,
      ),
    };
  });

  return {
    startedSessions,
    completedSessions,
    cartSessions,
    checkoutSessions,
    purchaseSessions,

    completionRatePct: calculatePct(
      completedSessions,
      startedSessions,
    ),

    conversionRatePct: calculatePct(
      purchaseSessions,
      startedSessions,
    ),

    funnel,
  };
}