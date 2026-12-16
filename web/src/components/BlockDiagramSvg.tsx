import { useId } from 'react';

const SERIF = '"STIX Two Text", Georgia, serif';
const MONO = '"JetBrains Mono", monospace';
const SANS = 'Inter, system-ui, sans-serif';

function ArrowDefs({ uid }: { uid: string }) {
  const mk = (name: string, fill: string) => (
    <marker
      id={`${uid}-${name}`}
      viewBox="0 0 8 8"
      refX="7"
      refY="4"
      markerWidth="6.5"
      markerHeight="6.5"
      orient="auto-start-reverse"
    >
      <path d="M 0 1 L 7.5 4 L 0 7 z" fill={fill} />
    </marker>
  );
  return (
    <defs>
      {mk('ink', '#1A1A1A')}
      {mk('crimson', '#B83A3A')}
      {mk('slate', '#3B6E8C')}
      {mk('sage', '#4A7C59')}
    </defs>
  );
}

/**
 * 1. End-to-end modeling-to-frequency-analysis workflow chart.
 */
export function ControlPipelineFlowchartSvg() {
  const uid = useId().replace(/:/g, '');
  const stages = [
    {
      num: '01',
      title: 'Mechanism',
      sub: 'q, T, V, F',
      accent: '#1A1A1A',
      fill: '#EFECE4',
    },
    {
      num: '02',
      title: 'ODE / Lagrange',
      sub: 'M q\'\' + C q\' + K q = u',
      accent: '#B83A3A',
      fill: '#F4DFDD',
    },
    {
      num: '03',
      title: 'Laplace',
      sub: 's-domain, q(0) = 0',
      accent: '#3B6E8C',
      fill: '#DFECF2',
    },
    {
      num: '04',
      title: 'Block Diagram',
      sub: 'Summers & feedback',
      accent: '#4A7C59',
      fill: '#E2ECE5',
    },
    {
      num: '05',
      title: 'Transfer G(s)',
      sub: 'Z(s) / R(s) poles & zeros',
      accent: '#1A1A1A',
      fill: '#FFFFFF',
    },
    {
      num: '06',
      title: 'Response & Plots',
      sub: 'Step, Locus, Bode, Nyquist',
      accent: '#B83A3A',
      fill: '#F4DFDD',
    },
  ];

  const boxW = 112;
  const gap = 16;
  const startX = 12;
  const W = startX * 2 + stages.length * boxW + (stages.length - 1) * gap;
  const H = 96;

  return (
    <div className="overflow-x-auto rounded-lg border border-[#D8D5CC] bg-[#FCFBF8] p-2">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mx-auto h-auto min-w-[680px] w-full select-none"
        role="img"
        aria-label="Engineering modeling and control workflow from physical mechanism to Bode and Nyquist analysis"
      >
        <ArrowDefs uid={uid} />
        {stages.map((st, idx) => {
          const x = startX + idx * (boxW + gap);
          const y = 16;
          const bh = 64;
          const nextX = x + boxW + gap;
          return (
            <g key={st.num}>
              <rect
                x={x}
                y={y}
                width={boxW}
                height={bh}
                rx={4}
                fill={st.fill}
                stroke={st.accent}
                strokeWidth={1.35}
              />
              <text
                x={x + 8}
                y={y + 15}
                fontFamily={MONO}
                fontSize={9}
                fontWeight={600}
                fill={st.accent}
              >
                STEP {st.num}
              </text>
              <text
                x={x + boxW * 0.5}
                y={y + 34}
                textAnchor="middle"
                fontFamily={SERIF}
                fontSize={12.5}
                fontWeight={600}
                fill="#1A1A1A"
              >
                {st.title}
              </text>
              <text
                x={x + boxW * 0.5}
                y={y + 50}
                textAnchor="middle"
                fontFamily={MONO}
                fontSize={8.5}
                fill="#6E6B63"
              >
                {st.sub}
              </text>
              {idx < stages.length - 1 && (
                <line
                  x1={x + boxW}
                  y1={y + bh * 0.5}
                  x2={nextX - 2}
                  y2={y + bh * 0.5}
                  stroke="#1A1A1A"
                  strokeWidth={1.4}
                  markerEnd={`url(#${uid}-ink)`}
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * 2. Canonical single-loop closed feedback topology with disturbance injection.
 */
export function GenericFeedbackDiagramSvg() {
  const uid = useId().replace(/:/g, '');
  return (
    <div className="rounded-lg border border-[#D8D5CC] bg-[#FCFBF8] p-2">
      <svg
        viewBox="0 0 640 190"
        className="mx-auto h-auto w-full select-none"
        role="img"
        aria-label="Canonical negative feedback block diagram with controller C(s), disturbance D(s), plant P(s), and sensor H(s)"
      >
        <ArrowDefs uid={uid} />
        {/* Reference R(s) -> Error summer */}
        <line x1="22" y1="68" x2="80" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <text x="44" y="60" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={13} fill="#1A1A1A">
          R(s)
        </text>
        <circle cx="92" cy="68" r="11" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth={1.4} />
        <text x="86" y="64" fontFamily={MONO} fontSize={10} fill="#1A1A1A">+</text>
        <text x="86" y="88" fontFamily={MONO} fontSize={11} fill="#B83A3A">−</text>

        {/* Error E(s) -> Controller C(s) */}
        <line x1="103" y1="68" x2="174" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <text x="139" y="60" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={12.5} fill="#B83A3A">
          E(s)
        </text>
        <rect x="176" y="46" width="96" height="44" rx={3} fill="#DFECF2" stroke="#3B6E8C" strokeWidth={1.5} />
        <text x="224" y="66" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={15} fill="#1A1A1A">
          C(s)
        </text>
        <text x="224" y="81" textAnchor="middle" fontFamily={SANS} fontSize={9} fill="#6E6B63">
          Controller
        </text>

        {/* U(s) -> Disturbance summer */}
        <line x1="272" y1="68" x2="328" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <text x="300" y="60" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={12.5} fill="#3B6E8C">
          U(s)
        </text>
        <circle cx="340" cy="68" r="11" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth={1.4} />
        <text x="323" y="63" fontFamily={MONO} fontSize={10} fill="#1A1A1A">+</text>
        <text x="345" y="51" fontFamily={MONO} fontSize={10} fill="#4A7C59">+</text>

        {/* Disturbance input D(s) */}
        <line x1="340" y1="18" x2="340" y2="55" stroke="#4A7C59" strokeWidth={1.4} markerEnd={`url(#${uid}-sage)`} />
        <text x="352" y="25" fontFamily={SERIF} fontStyle="italic" fontSize={12.5} fill="#4A7C59">
          D(s)
        </text>

        {/* Disturbance summer -> Plant P(s) -> Output Y(s) */}
        <line x1="351" y1="68" x2="404" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <rect x="406" y="46" width="108" height="44" rx={3} fill="#F4DFDD" stroke="#B83A3A" strokeWidth={1.5} />
        <text x="460" y="66" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={15} fill="#1A1A1A">
          P(s)
        </text>
        <text x="460" y="81" textAnchor="middle" fontFamily={SANS} fontSize={9} fill="#6E6B63">
          Mechanical Plant
        </text>

        <line x1="514" y1="68" x2="606" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <text x="585" y="60" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={13} fill="#1A1A1A">
          Y(s)
        </text>

        {/* Feedback branch & Sensor H(s) */}
        <circle cx="554" cy="68" r="3" fill="#1A1A1A" />
        <polyline points="554,68 554,142 362,142" fill="none" stroke="#1A1A1A" strokeWidth={1.4} markerEnd={`url(#${uid}-ink)`} />
        <rect x="262" y="122" width="98" height="40" rx={3} fill="#EFECE4" stroke="#6E6B63" strokeWidth={1.4} />
        <text x="311" y="141" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={14} fill="#1A1A1A">
          H(s)
        </text>
        <text x="311" y="155" textAnchor="middle" fontFamily={SANS} fontSize={8.5} fill="#6E6B63">
          Sensor (H = 1 unity)
        </text>
        <polyline points="262,142 92,142 92,81" fill="none" stroke="#1A1A1A" strokeWidth={1.4} markerEnd={`url(#${uid}-ink)`} />
      </svg>
    </div>
  );
}

/**
 * 3. Direct mapping from second-order ODE (m x'' + c x' + k x = u) to all-integrator block diagram.
 */
export function OdeToIntegratorDiagramSvg() {
  const uid = useId().replace(/:/g, '');
  return (
    <div className="rounded-lg border border-[#D8D5CC] bg-[#FCFBF8] p-2">
      <svg
        viewBox="0 0 640 218"
        className="mx-auto h-auto w-full select-none"
        role="img"
        aria-label="Integrator block diagram constructed directly from m x'' = u - c x' - k x"
      >
        <ArrowDefs uid={uid} />
        <text x="16" y="18" fontFamily={MONO} fontSize={10} fill="#6E6B63">
          x''(t) = (1/m) [ u(t) − c x'(t) − k x(t) ]   →   Laplace:  s²X(s) = (1/m) [ U(s) − c s X(s) − k X(s) ]
        </text>

        {/* u(t) -> main summing junction */}
        <line x1="20" y1="68" x2="74" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <text x="44" y="60" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={13} fill="#1A1A1A">
          U(s)
        </text>
        <circle cx="86" cy="68" r="11" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth={1.4} />
        <text x="69" y="63" fontFamily={MONO} fontSize={10} fill="#1A1A1A">+</text>
        <text x="74" y="88" fontFamily={MONO} fontSize={10.5} fill="#B83A3A">−</text>
        <text x="91" y="89" fontFamily={MONO} fontSize={10.5} fill="#4A7C59">−</text>

        {/* Gain 1/m */}
        <line x1="97" y1="68" x2="146" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <rect x="148" y="48" width="60" height="40" rx={3} fill="#EFECE4" stroke="#1A1A1A" strokeWidth={1.4} />
        <text x="178" y="72" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={14} fill="#1A1A1A">
          1 / m
        </text>

        {/* s^2 X(s) -> Integrator 1/s */}
        <line x1="208" y1="68" x2="274" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <text x="240" y="60" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={12.5} fill="#1A1A1A">
          x'' (s²X)
        </text>
        <rect x="276" y="48" width="66" height="40" rx={3} fill="#DFECF2" stroke="#3B6E8C" strokeWidth={1.5} />
        <text x="309" y="72" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={15} fill="#1A1A1A">
          1 / s
        </text>

        {/* s X(s) -> Integrator 1/s */}
        <line x1="342" y1="68" x2="414" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <text x="378" y="60" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={12.5} fill="#3B6E8C">
          x' (sX)
        </text>
        <rect x="416" y="48" width="66" height="40" rx={3} fill="#DFECF2" stroke="#3B6E8C" strokeWidth={1.5} />
        <text x="449" y="72" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={15} fill="#1A1A1A">
          1 / s
        </text>

        {/* Output X(s) */}
        <line x1="482" y1="68" x2="594" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <text x="564" y="60" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={13} fill="#1A1A1A">
          X(s)
        </text>

        {/* Damping feedback loop -c from velocity pickoff */}
        <circle cx="384" cy="68" r="3" fill="#4A7C59" />
        <polyline points="384,68 384,126 296,126" fill="none" stroke="#4A7C59" strokeWidth={1.35} markerEnd={`url(#${uid}-sage)`} />
        <rect x="234" y="109" width="60" height="34" rx={3} fill="#E2ECE5" stroke="#4A7C59" strokeWidth={1.35} />
        <text x="264" y="130" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={13.5} fill="#1A1A1A">
          c
        </text>
        <polyline points="234,126 91,126 91,80" fill="none" stroke="#4A7C59" strokeWidth={1.35} markerEnd={`url(#${uid}-sage)`} />

        {/* Spring stiffness feedback loop -k from displacement pickoff */}
        <circle cx="534" cy="68" r="3" fill="#B83A3A" />
        <polyline points="534,68 534,180 296,180" fill="none" stroke="#B83A3A" strokeWidth={1.35} markerEnd={`url(#${uid}-crimson)`} />
        <rect x="234" y="163" width="60" height="34" rx={3} fill="#F4DFDD" stroke="#B83A3A" strokeWidth={1.35} />
        <text x="264" y="184" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={13.5} fill="#1A1A1A">
          k
        </text>
        <polyline points="234,180 81,180 81,80" fill="none" stroke="#B83A3A" strokeWidth={1.35} markerEnd={`url(#${uid}-crimson)`} />
      </svg>
    </div>
  );
}

/**
 * 4. System 01 live parameter-reactive two-mass coupled block diagram.
 */
export function CoupledMsdBlockDiagramSvg({
  m1,
  m2,
  k1,
  k2,
  c1,
  c2,
  outputIdx,
}: {
  m1: number;
  m2: number;
  k1: number;
  k2: number;
  c1: number;
  c2: number;
  outputIdx: number;
}) {
  const uid = useId().replace(/:/g, '');
  const d1s = (c1 + c2).toFixed(2);
  const k12 = (k1 + k2).toFixed(1);
  const z2 = c2.toFixed(2);
  const kz = k2.toFixed(1);

  return (
    <div className="rounded-lg border border-[#D8D5CC] bg-[#FCFBF8] p-2">
      <svg
        viewBox="0 0 650 220"
        className="mx-auto h-auto w-full select-none"
        role="img"
        aria-label="Live coupled mass-spring-damper block diagram showing m1 forward path and m2 absorber feedback branch"
      >
        <ArrowDefs uid={uid} />
        {/* Input U(s) -> Summing junction */}
        <line x1="16" y1="68" x2="74" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <text x="42" y="60" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={13} fill="#1A1A1A">
          U(s)
        </text>
        <circle cx="86" cy="68" r="11" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth={1.4} />
        <text x="69" y="63" fontFamily={MONO} fontSize={10} fill="#1A1A1A">+</text>
        <text x="90" y="90" fontFamily={MONO} fontSize={10} fill="#4A7C59">+</text>

        {/* Primary mass block G_m1(s) */}
        <line x1="97" y1="68" x2="146" y2="68" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <rect
          x="148"
          y="40"
          width="210"
          height="56"
          rx={4}
          fill={outputIdx === 0 ? '#F4DFDD' : '#FFFFFF'}
          stroke="#B83A3A"
          strokeWidth={outputIdx === 0 ? 2 : 1.4}
        />
        <text x="253" y="60" textAnchor="middle" fontFamily={MONO} fontSize={9.5} fill="#1A1A1A">
          1
        </text>
        <line x1="164" y1="66" x2="342" y2="66" stroke="#1A1A1A" strokeWidth={0.9} />
        <text x="253" y="81" textAnchor="middle" fontFamily={MONO} fontSize={9.5} fill="#1A1A1A">
          {m1.toFixed(1)}s² + {d1s}s + {k12}
        </text>

        {/* Output X1(s) */}
        <line x1="358" y1="68" x2="622" y2="68" stroke="#B83A3A" strokeWidth={1.6} markerEnd={`url(#${uid}-crimson)`} />
        <text x="582" y="58" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={13} fill="#B83A3A">
          X₁(s) {outputIdx === 0 ? '[y]' : ''}
        </text>

        {/* Secondary branch pickoff from X1 -> coupling (c2 s + k2) / (m2 s^2 + c2 s + k2) -> X2 */}
        <circle cx="440" cy="68" r="3" fill="#1A1A1A" />
        <polyline points="440,68 440,148 486,148" fill="none" stroke="#3B6E8C" strokeWidth={1.45} markerEnd={`url(#${uid}-slate)`} />
        <rect
          x="488"
          y="120"
          width="144"
          height="56"
          rx={4}
          fill={outputIdx === 1 ? '#DFECF2' : '#FFFFFF'}
          stroke="#3B6E8C"
          strokeWidth={outputIdx === 1 ? 2 : 1.4}
        />
        <text x="560" y="140" textAnchor="middle" fontFamily={MONO} fontSize={9.2} fill="#1A1A1A">
          {z2}s + {kz}
        </text>
        <line x1="500" y1="146" x2="620" y2="146" stroke="#1A1A1A" strokeWidth={0.9} />
        <text x="560" y="161" textAnchor="middle" fontFamily={MONO} fontSize={9.2} fill="#1A1A1A">
          {m2.toFixed(1)}s² + {z2}s + {kz}
        </text>

        {/* X2(s) pickoff & coupling reaction back to m1 */}
        <polyline points="488,148 488,148" fill="none" />
        <line x1="560" y1="176" x2="560" y2="196" stroke="#3B6E8C" strokeWidth={1.2} />
        <text x="560" y="210" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={12.5} fill="#3B6E8C">
          X₂(s) {outputIdx === 1 ? '[y]' : ''}
        </text>

        {/* Reaction force block (c2 s + k2) feeding back from X2 to primary summer */}
        <polyline points="560,196 312,196" fill="none" stroke="#4A7C59" strokeWidth={1.35} markerEnd={`url(#${uid}-sage)`} />
        <rect x="192" y="178" width="118" height="34" rx={4} fill="#E2ECE5" stroke="#4A7C59" strokeWidth={1.4} />
        <text x="251" y="199" textAnchor="middle" fontFamily={MONO} fontSize={9.5} fill="#1A1A1A">
          {z2}s + {kz}
        </text>
        <polyline points="192,196 86,196 86,81" fill="none" stroke="#4A7C59" strokeWidth={1.35} markerEnd={`url(#${uid}-sage)`} />
        <text x="136" y="188" textAnchor="middle" fontFamily={SANS} fontSize={8.5} fill="#4A7C59">
          Coupling reaction
        </text>
      </svg>
    </div>
  );
}

/**
 * 5. System 02 live parameter-reactive PID + saturation + anti-windup + derivative-on-measurement diagram.
 */
export function PidMsdBlockDiagramSvg({
  m,
  k,
  c,
  kp,
  ki,
  kd,
  uMax,
  antiWindup,
}: {
  m: number;
  k: number;
  c: number;
  kp: number;
  ki: number;
  kd: number;
  uMax: number;
  antiWindup: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  return (
    <div className="rounded-lg border border-[#D8D5CC] bg-[#FCFBF8] p-2">
      <svg
        viewBox="0 0 650 232"
        className="mx-auto h-auto w-full select-none"
        role="img"
        aria-label="Live PID controller block diagram with integrator anti-windup clamp and derivative-on-measurement feedback"
      >
        <ArrowDefs uid={uid} />
        {/* Setpoint R -> input summer */}
        <line x1="12" y1="74" x2="54" y2="74" stroke="#4A7C59" strokeWidth={1.5} markerEnd={`url(#${uid}-sage)`} />
        <text x="30" y="65" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={13} fill="#4A7C59">
          R(s)
        </text>
        <circle cx="66" cy="74" r="10" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth={1.4} />
        <text x="50" y="69" fontFamily={MONO} fontSize={10} fill="#1A1A1A">+</text>
        <text x="70" y="95" fontFamily={MONO} fontSize={11} fill="#B83A3A">−</text>

        {/* Error E -> P & I parallel split */}
        <line x1="76" y1="74" x2="112" y2="74" stroke="#1A1A1A" strokeWidth={1.4} />
        <circle cx="112" cy="74" r="2.8" fill="#1A1A1A" />
        <text x="94" y="66" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={11.5} fill="#1A1A1A">
          e
        </text>

        {/* P branch */}
        <polyline points="112,74 112,44 134,44" fill="none" stroke="#3B6E8C" strokeWidth={1.4} markerEnd={`url(#${uid}-slate)`} />
        <rect x="136" y="28" width="76" height="32" rx={3} fill="#DFECF2" stroke="#3B6E8C" strokeWidth={1.4} />
        <text x="174" y="48" textAnchor="middle" fontFamily={MONO} fontSize={9.5} fill="#1A1A1A">
          Kp={kp.toFixed(1)}
        </text>
        <polyline points="212,44 238,44 238,62" fill="none" stroke="#3B6E8C" strokeWidth={1.4} markerEnd={`url(#${uid}-slate)`} />

        {/* I branch */}
        <polyline points="112,74 112,102 134,102" fill="none" stroke="#B83A3A" strokeWidth={1.4} markerEnd={`url(#${uid}-crimson)`} />
        <rect x="136" y="86" width="76" height="32" rx={3} fill="#F4DFDD" stroke="#B83A3A" strokeWidth={1.4} />
        <text x="174" y="106" textAnchor="middle" fontFamily={MONO} fontSize={9.5} fill="#1A1A1A">
          Ki={ki.toFixed(1)} / s
        </text>
        <polyline points="212,102 238,102 238,86" fill="none" stroke="#B83A3A" strokeWidth={1.4} markerEnd={`url(#${uid}-crimson)`} />

        {/* Control Summer (receives P + I - Kd s X) */}
        <circle cx="238" cy="74" r="10" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth={1.4} />
        <text x="242" y="61" fontFamily={MONO} fontSize={9.5} fill="#3B6E8C">+</text>
        <text x="225" y="96" fontFamily={MONO} fontSize={9.5} fill="#B83A3A">+</text>
        <text x="244" y="97" fontFamily={MONO} fontSize={10.5} fill="#4A7C59">−</text>

        {/* Saturation block */}
        <line x1="248" y1="74" x2="278" y2="74" stroke="#1A1A1A" strokeWidth={1.4} markerEnd={`url(#${uid}-ink)`} />
        <rect x="280" y="54" width="68" height="40" rx={3} fill="#EFECE4" stroke="#1A1A1A" strokeWidth={1.4} />
        <text x="314" y="72" textAnchor="middle" fontFamily={MONO} fontSize={9} fontWeight={600} fill="#1A1A1A">
          ±{uMax.toFixed(0)} N
        </text>
        <text x="314" y="86" textAnchor="middle" fontFamily={SANS} fontSize={8} fill="#6E6B63">
          {antiWindup ? 'AW Clamp ON' : 'No AW'}
        </text>

        {/* Optional dashed Anti-Windup link back to I block */}
        {antiWindup && (
          <polyline
            points="314,94 314,132 174,132 174,120"
            fill="none"
            stroke="#4A7C59"
            strokeWidth={1.2}
            strokeDasharray="3 2"
            markerEnd={`url(#${uid}-sage)`}
          />
        )}

        {/* Disturbance summer & Plant block */}
        <line x1="348" y1="74" x2="386" y2="74" stroke="#1A1A1A" strokeWidth={1.4} markerEnd={`url(#${uid}-ink)`} />
        <text x="367" y="65" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={11.5} fill="#B83A3A">
          u
        </text>
        <circle cx="396" cy="74" r="9" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth={1.3} />
        <line x1="396" y1="26" x2="396" y2="63" stroke="#3B6E8C" strokeWidth={1.3} markerEnd={`url(#${uid}-slate)`} />
        <text x="412" y="34" fontFamily={SERIF} fontStyle="italic" fontSize={11.5} fill="#3B6E8C">
          D(s)
        </text>

        <line x1="405" y1="74" x2="434" y2="74" stroke="#1A1A1A" strokeWidth={1.4} markerEnd={`url(#${uid}-ink)`} />
        <rect x="436" y="46" width="144" height="56" rx={4} fill="#FFFFFF" stroke="#1A1A1A" strokeWidth={1.6} />
        <text x="508" y="65" textAnchor="middle" fontFamily={MONO} fontSize={9.5} fill="#1A1A1A">
          1
        </text>
        <line x1="450" y1="71" x2="566" y2="71" stroke="#1A1A1A" strokeWidth={0.9} />
        <text x="508" y="86" textAnchor="middle" fontFamily={MONO} fontSize={9.2} fill="#1A1A1A">
          {m.toFixed(1)}s² + {c.toFixed(2)}s + {k.toFixed(1)}
        </text>

        {/* Output X(s) */}
        <line x1="580" y1="74" x2="636" y2="74" stroke="#1A1A1A" strokeWidth={1.5} markerEnd={`url(#${uid}-ink)`} />
        <text x="622" y="64" textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={13} fill="#1A1A1A">
          X(s)
        </text>

        {/* Derivative-on-measurement feedback -Kd*s */}
        <circle cx="598" cy="74" r="3" fill="#4A7C59" />
        <polyline points="598,74 598,162 426,162" fill="none" stroke="#4A7C59" strokeWidth={1.35} markerEnd={`url(#${uid}-sage)`} />
        <rect x="332" y="146" width="92" height="32" rx={3} fill="#E2ECE5" stroke="#4A7C59" strokeWidth={1.4} />
        <text x="378" y="166" textAnchor="middle" fontFamily={MONO} fontSize={9.2} fill="#1A1A1A">
          Kd={kd.toFixed(1)} · s
        </text>
        <polyline points="332,162 238,162 238,86" fill="none" stroke="#4A7C59" strokeWidth={1.35} markerEnd={`url(#${uid}-sage)`} />
        <text x="480" y="154" textAnchor="middle" fontFamily={SANS} fontSize={8.5} fill="#4A7C59">
          Derivative on measurement (−Kd v)
        </text>

        {/* Outer unity feedback loop */}
        <polyline points="598,162 598,208 66,208 66,86" fill="none" stroke="#1A1A1A" strokeWidth={1.4} markerEnd={`url(#${uid}-ink)`} />
        <text x="332" y="201" textAnchor="middle" fontFamily={SANS} fontSize={8.5} fill="#6E6B63">
          Unity feedback (H = 1)
        </text>
      </svg>
    </div>
  );
}
