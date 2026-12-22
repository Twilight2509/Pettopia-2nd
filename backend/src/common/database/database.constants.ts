/** Tên kết nối Mongo cho từng module — mỗi module vẫn dùng database riêng như khi còn là microservice */
export const DB_CONNECTIONS = {
  auth: 'auth',
  billing: 'billing',
  communication: 'communication',
  customer: 'customer',
  healthcare: 'healthcare',
  partner: 'partner',
  petcare: 'petcare',
} as const;
