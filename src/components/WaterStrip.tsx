/**
 * Crisp 2px subtle oceanic accent hairline separating sections without unlabeled bulk.
 */
export function WaterStrip({ className = '' }: { height?: number; className?: string }) {
  return (
    <div
      className={`w-full h-[2px] ${className}`}
      style={{
        background:
          'linear-gradient(90deg, var(--water-pale) 0%, var(--water-2) 55%, var(--water-deep) 100%)',
      }}
      aria-hidden="true"
    />
  );
}
