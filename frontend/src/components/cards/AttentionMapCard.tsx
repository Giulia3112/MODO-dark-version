import type { AttentionMapPoint } from '../../../../shared/types';
import { Card } from '../Card';

/** Equirectangular projection into the 1000x500 viewBox. */
const px = (lng: number) => ((lng + 180) / 360) * 1000;
const py = (lat: number) => ((90 - lat) / 180) * 500;

/** Stylized dotted world map (same landmass silhouettes as the marketing site). */
const LAND_PATHS = [
  'M75 75 C130 52 210 55 260 75 C300 90 295 120 275 140 C258 158 268 170 260 182 C250 196 235 205 240 220 C244 232 235 242 225 238 C210 232 205 218 195 205 C180 188 150 175 115 160 C80 145 55 120 60 98 C63 86 68 80 75 75 Z',
  'M355 45 C375 38 395 45 398 60 C400 75 388 88 370 90 C352 92 340 80 342 63 C344 53 348 48 355 45 Z',
  'M285 245 C320 235 380 250 400 275 C415 295 400 320 380 335 C360 350 345 370 335 395 C328 415 320 430 310 428 C300 426 302 405 305 385 C308 362 295 340 285 318 C275 296 268 262 285 245 Z',
  'M480 135 C470 120 485 100 505 95 C520 68 545 60 560 72 C585 70 620 85 615 105 C610 122 590 130 570 135 C550 142 530 150 515 155 C498 160 486 150 480 135 Z',
  'M470 160 C495 148 550 150 585 165 C615 178 640 205 630 230 C620 252 600 255 585 270 C575 295 575 325 565 345 C555 363 540 360 532 342 C524 322 528 300 520 278 C510 255 480 240 465 215 C452 192 455 172 470 160 Z',
  'M575 120 C600 75 680 55 770 60 C850 64 910 78 935 98 C950 112 935 130 905 138 C870 148 840 150 810 160 C780 170 750 175 720 178 C690 181 650 180 620 170 C598 162 585 140 575 120 Z',
  'M695 185 C715 178 738 183 740 200 C742 215 728 235 718 248 C710 258 700 254 697 242 C692 225 688 198 695 185 Z',
  'M615 175 C630 168 650 172 655 185 C658 198 645 212 630 218 C618 222 608 212 608 198 Z',
  'M825 305 C840 290 875 288 895 300 C912 312 910 335 895 347 C878 358 848 358 833 345 C820 333 815 318 825 305 Z',
];

export function AttentionMapCard({ points }: { points: AttentionMapPoint[] }) {
  return (
    <Card title="Attention Map" pill="SINAIS GLOBAIS · INFLUÊNCIA EM DECISÕES" className="col-8">
      <svg className="chart" viewBox="0 0 1000 470" aria-label="Mapa global de influência">
        <defs>
          <pattern id="mapDots" width="9" height="9" patternUnits="userSpaceOnUse">
            <circle cx="4.5" cy="4.5" r="1.4" fill="rgba(255,255,255,0.2)" />
          </pattern>
          <clipPath id="mapLand">
            {LAND_PATHS.map((d) => <path key={d.slice(0, 20)} d={d} />)}
            <ellipse cx="627" cy="310" rx="9" ry="20" />
            <ellipse cx="778" cy="212" rx="24" ry="15" />
            <ellipse cx="800" cy="258" rx="26" ry="8" />
            <ellipse cx="905" cy="150" rx="8" ry="19" transform="rotate(18 905 150)" />
          </clipPath>
          <radialGradient id="hotGrad">
            <stop offset="0%" stopColor="#FFD400" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#FF7A2F" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#FF7A2F" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="emergGrad">
            <stop offset="0%" stopColor="#9FD0FF" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#2F7BFF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#2F7BFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1000" height="500" fill="url(#mapDots)" clipPath="url(#mapLand)" />

        {points.map((p) => {
          const x = px(p.lng);
          const y = py(p.lat);
          const r = 18 + (p.influenceScore / 100) * 34;
          return (
            <g key={p.source}>
              <circle cx={x} cy={y} r={r} fill={`url(#${p.kind === 'hot' ? 'hotGrad' : 'emergGrad'})`} style={{ filter: 'blur(2px)' }} />
              <circle cx={x} cy={y} r="4" fill={p.kind === 'hot' ? '#FFD400' : '#6EA5FF'} />
              <text
                x={x + 10} y={y - 8}
                fontFamily="'IBM Plex Mono', monospace" fontSize="12.5"
                fill={p.kind === 'hot' ? '#FFD400' : '#6EA5FF'}
              >
                {p.source} · {p.influenceScore}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{ display: 'flex', gap: 22, marginTop: 8, fontSize: 11.5, color: 'var(--ink-dim)' }}>
        <span><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--yellow)', marginRight: 7 }} />Alta influência nas decisões</span>
        <span><i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--blue)', marginRight: 7 }} />Sinal emergente sub-atendido</span>
      </div>
    </Card>
  );
}
