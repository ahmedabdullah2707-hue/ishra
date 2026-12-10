/** مدد الغياب للتذكير التلقائي (مشتركة بين السيرفر والواجهة) */
export const PERIOD_DAYS = { week: 7, two_weeks: 14, month: 30, two_months: 60, three_months: 90, year: 365 } as const;
export type Period = keyof typeof PERIOD_DAYS;
export const PERIOD_LABEL: Record<Period, string> = {
  week: "أسبوع", two_weeks: "أسبوعين", month: "شهر", two_months: "شهرين", three_months: "٣ أشهر", year: "سنة",
};
/** اللي تطلع للمدير كخيارات (السنة باقية بس للإعدادات القديمة) */
export const PERIOD_CHOICES: Period[] = ["week", "two_weeks", "month", "two_months", "three_months"];
export const PERIODS = Object.keys(PERIOD_DAYS) as [Period, ...Period[]];
