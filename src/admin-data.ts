export type AdminOverview = {
  profiles: {
    total: number;
    published: number;
    pending: number;
    draft: number;
    rejected: number;
    available: number;
    busy: number;
    views: number;
  };
  photos: {
    total: number;
    approved: number;
    unapproved: number;
    bytes: number;
  };
  accounts: {
    total: number;
    models: number;
    administrators: number;
    verifiedModels: number;
    unverifiedModels: number;
    new7Days: number;
    new30Days: number;
  };
  topModels: {
    id: string;
    name: string;
    cityName: string;
    viewCount: number;
  }[];
  audit: {
    id: string;
    action: string;
    createdAt: number;
    profileName: string | null;
  }[];
  generatedAt: number;
};
export const auditLabels: Record<string, string> = {
  review_private: "عرض ملف للمراجعة",
  publication_published: "نشر ملف",
  publication_draft: "إلغاء نشر ملف",
  publication_rejected: "طلب تعديل",
  "console:grant": "منح صلاحية الإدارة",
  "console:revoke": "إلغاء صلاحية الإدارة",
};
export const number = (value: number) =>
  new Intl.NumberFormat("ar-SA").format(value);
