// The icons, on a 32 by 32 grid, in the sixteen-ish colours of the time.
//
// R draws [x, y, w, h, colour] boxes; anything not boxy is a path beside them.

const R = ({ of }) => of.map(([x, y, w, h, fill], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />)
const K = '#000', W = '#fff', G = '#c0c0c0', D = '#808080', N = '#000080', T = '#008080'

const monitor = (screen) => [
  [2, 3, 28, 21, K], [3, 4, 26, 19, G], [3, 4, 26, 1, W], [3, 4, 1, 19, W], [5, 6, 22, 15, K], [6, 7, 20, 13, screen],
  [11, 24, 10, 2, D], [7, 26, 18, 3, K], [8, 26, 16, 2, G], [24, 22, 2, 1, '#0c0'],
]

const DRAWN = {
  browser: <>
    <circle cx="16" cy="16" r="13" fill={K} /><circle cx="16" cy="16" r="12" fill="#1c6fd1" />
    <path d="M7 9l5-4 6 1-2 4-4 1-1 5-4 1-2-4zM18 14l7-2 3 5-3 6-5 3-2-5zM11 20l4 1 1 5-3 1z" fill="#2fae4a" />
    <path d="M16 4a12 12 0 0 0 0 24M16 4a12 12 0 0 1 0 24M4 16h24" fill="none" stroke={W} strokeOpacity=".55" />
  </>,
  folder: <R of={[[3, 7, 11, 4, K], [4, 8, 9, 3, '#ffe680'], [2, 10, 28, 18, K], [3, 11, 26, 16, '#ffd84a'], [3, 11, 26, 1, '#fff6c0'], [3, 11, 1, 16, '#fff6c0'], [28, 12, 1, 15, '#b08a10'], [4, 26, 25, 1, '#b08a10']]} />,
  document: <>
    <path d="M6 1h15l6 6v24H6z" fill={K} /><path d="M7 2h13v6h6v22H7z" fill={W} /><path d="M21 2.500V7h4.500z" fill={G} />
    <R of={[[10, 7, 8, 1, D], [10, 20, 13, 1, D], [10, 23, 13, 1, D], [10, 26, 9, 1, D], [3, 9, 13, 10, K], [4, 10, 11, 8, N]]} />
    <path d="M5.500 11.500l1.500 5 2-4 2 4 1.500-5" fill="none" stroke={W} strokeWidth="1.300" />
  </>,
  campus: <>
    <R of={[[4, 14, 24, 14, K], [5, 15, 22, 12, '#f0dcae'], [3, 27, 26, 3, K], [4, 28, 24, 1, G]]} />
    <path d="M16 3l14 10v2H2v-2z" fill={K} /><path d="M16 4.6L27 13H5z" fill="#c8503c" />
    <R of={[[7, 16, 3, 11, W], [13, 16, 2, 11, W], [17, 16, 2, 11, W], [22, 16, 3, 11, W], [15, 18, 2, 9, '#5a3a1c'], [10, 16, 1, 11, D], [25, 16, 1, 11, D], [15, 8, 2, 3, '#ffd84a']]} />
  </>,
  frekvens: <R of={[...monitor('#150a24'), [8, 13, 2, 4, '#f0f'], [11, 10, 2, 10, '#0ff'], [14, 12, 2, 6, '#f0f'], [17, 8, 2, 12, '#ff0'], [20, 11, 2, 8, '#0ff'], [23, 14, 2, 3, '#f0f']]} />,
  'initech-ai-kurs': <R of={[...monitor('#f4f7ff'), [10, 9, 9, 9, N], [11, 10, 7, 7, '#5b8def'], [12, 12, 2, 2, W], [15, 12, 2, 2, W], [12, 15, 5, 1, W], [21, 9, 3, 1, D], [21, 12, 3, 1, D], [21, 15, 3, 1, D]]} />,
  fjordquest: <><R of={monitor('#9fd4f5')} /><path d="M6 17l6-8 4 5 4-6 6 9z" fill="#2d5b52" /><path d="M12 9l2 3h-4zM20 8l2 3h-4z" fill={W} /><path d="M6 17h20v3H6z" fill="#0b4f8a" /></>,
  in2000: <>
    <R of={[[8, 1, 16, 30, K], [9, 2, 14, 28, '#303848'], [10, 5, 12, 20, '#7cc4f4'], [14, 27, 4, 1, G]]} />
    <circle cx="18" cy="11" r="4" fill="#ffd21f" /><path d="M11 17a3 3 0 0 1 3-3 4 4 0 0 1 6 2 2 2 0 0 1 0 4h-7a2 2 0 0 1-2-3z" fill={W} />
  </>,
  '3dpathfinding': <>
    <path d="M16 2l13 7v14l-13 7-13-7V9z" fill={K} /><path d="M16 3.4L27.6 9.6 16 16 4.4 9.6z" fill="#e8e8e8" />
    <path d="M4 10.8l11.3 6.2v11.6L4 22.4z" fill="#9a9ab8" /><path d="M28 10.8L16.7 17v11.6L28 22.4z" fill="#62628c" />
    <path d="M7 20v-5l4 2v5l3 2M18 24l4-2v-6l4-2" fill="none" stroke="#e00000" strokeWidth="2" />
  </>,
  'ml-project': <>
    <path d="M8 8l9 6 8-7M17 14l-7 10M17 14l8 9M10 24l15-1" stroke={K} strokeWidth="1.5" fill="none" />
    {[[8, 8, '#d22'], [25, 7, '#2a2'], [17, 14, '#fc0'], [10, 24, '#22c'], [25, 23, '#c2c']].map(([x, y, c]) => (
      <g key={c}><circle cx={x} cy={y} r="4.5" fill={K} /><circle cx={x} cy={y} r="3.5" fill={c} /><rect x={x - 2} y={y - 2} width="2" height="1" fill={W} /></g>
    ))}
  </>,
  in1060: <R of={[[12, 1, 8, 22, K], [13, 2, 6, 21, W], [15, 6, 2, 17, '#e01010'], [10, 21, 12, 10, K], [11, 22, 10, 8, '#e01010'], [12, 23, 3, 3, '#ff9090'], [20, 5, 4, 1, K], [20, 9, 3, 1, K], [20, 13, 4, 1, K], [20, 17, 3, 1, K]]} />,
  rocket: <>
    <R of={[[1, 1, 30, 30, '#0b0b2a'], [4, 5, 1, 1, W], [26, 7, 1, 1, W], [23, 25, 1, 1, W], [6, 24, 2, 2, W]]} />
    <path d="M16 3l5 8v10H11V11z" fill="#e8e8e8" /><path d="M16 3l5 8H11z" fill="#e01010" /><path d="M11 16l-5 7h5zM21 16l5 7h-5z" fill="#e01010" />
    <R of={[[14, 13, 4, 4, '#35b4ff'], [12, 21, 8, 2, D], [13, 23, 6, 3, '#ffb000'], [15, 26, 2, 3, '#ff5000']]} />
  </>,
  ducks: <>
    <path d="M6 14c0-6 9-7 10-1 0 2-1 3-1 3h9l4-3c0 8-3 11-9 11H11c-5 0-7-6-3-8-1 0-2-1-2-2z" fill="#ffd21f" stroke={K} />
    <path d="M6 12l-4 2 4 2z" fill="#ff7a00" stroke={K} strokeWidth=".7" /><rect x="9" y="11" width="2" height="2" fill={K} />
    <R of={[[1, 25, 30, 2, '#2f8fd6'], [3, 28, 24, 2, '#1c5fa8']]} />
  </>,
  drive: <>
    <R of={[[1, 1, 30, 15, '#ff7a59'], [1, 1, 30, 6, '#7a2f86'], [1, 16, 30, 15, '#1c3a34']]} />
    <circle cx="16" cy="13" r="6" fill="#ffd84a" /><path d="M1 16l7-7 6 7zM20 16l6-5 5 5z" fill="#2a1a4a" /><path d="M14 16h4l11 15H3z" fill="#444" />
    <R of={[[15, 18, 2, 2, W], [15, 22, 2, 3, W], [10, 24, 12, 5, '#d01020'], [12, 21, 8, 3, '#600'], [10, 26, 2, 1, '#ff0'], [20, 26, 2, 1, '#ff0'], [11, 29, 3, 2, K], [18, 29, 3, 2, K]]} />
  </>,
  // For projects without an icon of their own, by type.
  website: <R of={[...monitor(W), [6, 7, 20, 2, N], [8, 11, 10, 1, D], [8, 13, 14, 1, D], [8, 15, 12, 1, D]]} />,
  mobile: <R of={[[8, 1, 16, 30, K], [9, 2, 14, 28, G], [10, 5, 12, 20, T], [14, 27, 4, 1, K]]} />,
  hardware: <R of={[[5, 5, 22, 22, K], [6, 6, 20, 20, '#116b3a'], [11, 11, 10, 10, K], [12, 12, 8, 8, D], [2, 9, 3, 2, '#fc0'], [2, 15, 3, 2, '#fc0'], [2, 21, 3, 2, '#fc0'], [27, 9, 3, 2, '#fc0'], [27, 15, 3, 2, '#fc0'], [27, 21, 3, 2, '#fc0']]} />,
  research: <R of={[[6, 2, 20, 28, K], [7, 3, 18, 26, W], [10, 7, 12, 1, N], [10, 10, 12, 1, D], [10, 12, 9, 1, D], [10, 16, 2, 9, '#d22'], [14, 19, 2, 6, '#2a2'], [18, 14, 2, 11, '#22c']]} />,
}

export default function Icon({ name, type, size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
      {DRAWN[name] ?? DRAWN[type] ?? DRAWN.research}
    </svg>
  )
}
