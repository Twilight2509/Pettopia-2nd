/** Các token client cũ (mỗi token từng là một microservice) — nay cùng trỏ vào bus nội bộ */
export const LOCAL_BUS_CLIENT_TOKENS = [
  'AUTH_SERVICE',
  'BILLING_SERVICE',
  'COMMUNICATION_SERVICE',
  'CUSTOMER_SERVICE',
  'HEALTHCARE_SERVICE',
  'PARTNER_SERVICE',
  'PETCARE_SERVICE',
] as const;
