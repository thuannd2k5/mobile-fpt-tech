export const getEnrollmentIdFromInvoice = (
  enrollmentId?: string | { _id?: string },
): string | undefined =>
  typeof enrollmentId === "string" ? enrollmentId : enrollmentId?._id;

export const isEnrollmentScheduleVisible = (
  status: string | undefined,
  enrollmentId: string | undefined,
  paidEnrollmentIds: ReadonlySet<string>,
): boolean =>
  (status || "").trim().toUpperCase() === "STUDYING" &&
  !!enrollmentId &&
  paidEnrollmentIds.has(enrollmentId);
