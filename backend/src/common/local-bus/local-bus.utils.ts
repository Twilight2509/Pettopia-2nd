/** Clone giá trị theo cách nó đi qua mạng (JSON), giữ undefined nguyên vẹn */
export function cloneAsWire<T>(value: T): T {
  if (value === undefined) return value;
  return JSON.parse(JSON.stringify(value)) as T;
}
