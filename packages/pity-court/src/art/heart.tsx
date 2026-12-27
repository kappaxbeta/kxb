/** A vote. The pixel font has no heart in it. */
export function Heart({ size = 18, broken = false }: { size?: number; broken?: boolean }) {
  return (
    <svg viewBox="0 0 11 10" width={size} height={size} aria-hidden="true" shapeRendering="crispEdges" style={{ flex: 'none' }}>
      <path d="M2 0h2v1h1v1h1V1h1V0h2v1h1v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1V1h1z" fill={broken ? '#8b7bb8' : '#ff2f7e'} />
      <path d="M2 2h1v1H2zM3 1h1v1H3z" fill="#fff" opacity="0.8" />
    </svg>
  )
}
