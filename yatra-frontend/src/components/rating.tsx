export function Rating({ value, count }: { value: number | null; count: number }) {
  if (value === null) return <span className="text-sm text-stone-500">New</span>;
  return (
    <span className="text-sm text-stone-700">
      <span className="text-amber-500">★</span> {value.toFixed(1)}{" "}
      <span className="text-stone-500">({count})</span>
    </span>
  );
}