import { useId } from 'react'

export type PetMood = 'celebrating' | 'hopeful' | 'comforting'

export function StreakPet({ mood }: { mood: PetMood }) {
  const id = useId()
  const fill = (name: string) => `url(#${id}-${name})`
  const happy = mood === 'celebrating'
  const quiet = mood === 'comforting'
  const eyeY = quiet ? 125 : 119
  return <svg role="img" aria-label={`Ember the corgi ${happy ? 'grinning with both paws in the air' : quiet ? 'resting with droopy ears and a gentle expression' : 'perking up and looking eagerly ahead'}`} viewBox="0 0 270 292" className="pointer-events-none absolute right-[-24px] bottom-0 h-[94%] w-[58%] max-w-[390px] overflow-visible min-[420px]:right-[-2px] sm:h-full" preserveAspectRatio="xMidYMax meet">
    <defs>
      <radialGradient id={`${id}-aura`}><stop stopColor={happy ? '#e98454' : '#a76088'} stopOpacity=".52" /><stop offset="1" stopColor="#683059" stopOpacity="0" /></radialGradient>
      <radialGradient id={`${id}-fur`} cx=".35" cy=".18" r=".9"><stop stopColor="#ffd184"/><stop offset=".33" stopColor="#ee9b46"/><stop offset=".7" stopColor="#ba5524"/><stop offset="1" stopColor="#6e3025"/></radialGradient>
      <linearGradient id={`${id}-ear`} x1="20%" x2="80%" y2="100%"><stop stopColor="#ffbf69"/><stop offset=".55" stopColor="#de7935"/><stop offset="1" stopColor="#8a3922"/></linearGradient>
      <radialGradient id={`${id}-inner`} cx=".56" cy=".2" r=".92"><stop stopColor="#ecaa91"/><stop offset=".55" stopColor="#bb6e61"/><stop offset="1" stopColor="#713328"/></radialGradient>
      <radialGradient id={`${id}-cream`} cx=".37" cy=".19" r=".88"><stop stopColor="#fff9e9"/><stop offset=".56" stopColor="#f4e5ca"/><stop offset=".84" stopColor="#d8b69c"/><stop offset="1" stopColor="#aa7d70"/></radialGradient>
      <radialGradient id={`${id}-nose`} cx=".38" cy=".22" r=".84"><stop stopColor="#8e6659"/><stop offset=".54" stopColor="#503032"/><stop offset="1" stopColor="#291b25"/></radialGradient>
      <radialGradient id={`${id}-iris`} cx=".38" cy=".6" r=".67"><stop stopColor="#da9a51"/><stop offset=".7" stopColor="#87502f"/><stop offset="1" stopColor="#4a2726"/></radialGradient>
    </defs>
    <ellipse cx="142" cy="145" rx="126" ry="129" fill={fill('aura')} />
    <g fill="none" stroke="#ffd0ac" opacity=".19">
      <circle cx="144" cy="137" r="102" strokeDasharray="2 6" /><circle cx="144" cy="137" r="114" />
    </g>
    {!quiet && <g fill={happy ? '#ffdc9d' : '#ffc9a2'} opacity={happy ? 1 : .64}><path d="M45 62q2 10 11 12-9 2-11 12-2-10-11-12 9-2 11-12ZM239 53q1 8 9 10-8 2-9 10-2-8-10-10 8-2 10-10ZM245 162q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7Z"/><circle cx="59" cy="26" r="2"/><circle cx="217" cy="33" r="2.5"/></g>}
    <ellipse cx="140" cy="271" rx={happy ? 61 : 78} ry="9" fill="#160a1a" opacity=".67" />
    <g key={mood} className={happy ? 'animate-pet-cheer origin-[53%_87%]' : ''} transform={quiet ? 'translate(0 9)' : undefined}>
      <path d="M180 230c25 5 39-5 42-21 2-9-3-15-7-17 0 9-9 13-18 13l-15 4Z" fill={fill('fur')} />
      <path d="M95 215q-9 37 2 45 8 7 20 1l12-29m25 0 7 28q15 10 25-3 6-11-1-38" fill={fill('cream')} />
      <path d="M82 212c-3-26 17-51 59-53 34 0 57 21 60 48 3 31-20 42-58 43-35 1-57-13-61-38Z" fill={fill('fur')} />
      <path d="M110 178q11 5 31 1 16 4 31-2l-1 14 7-2-4 12 7-1-6 13 5-1q-10 27-36 30-25-1-39-27l4 1-7-13 6 1-5-13 7 1Z" fill={fill('cream')} />
      <g transform={quiet ? 'rotate(-15 89 95)' : 'rotate(-2 89 95)'}>
        <path d="M94 106C68 106 57 93 53 77 47 62 40 60 29 62c9-20 29-34 51-27 21 5 37 24 39 48Z" fill={fill('ear')} />
        <path d="M92 91C70 89 65 77 61 65c-2-7-6-10-11-12 23-7 49 10 55 27Z" fill={fill('inner')} />
        <path d="M42 51q26-19 52 1m-47 4q17-10 35-4" fill="none" stroke="#ffd09a" strokeOpacity=".66" strokeWidth="1.4" strokeLinecap="round" />
      </g>
      <g transform={quiet ? 'rotate(22 189 93)' : happy ? 'rotate(3 189 93)' : undefined}>
        <path d="M164 76c4-22 17-49 36-61 14-10 27 1 31 18 9 34-5 62-29 74Z" fill={fill('ear')} />
        <path d="M183 78c4-17 16-40 28-46 8-4 11 5 12 15 3 19-5 37-18 46Z" fill={fill('inner')} />
        <path d="M197 24q16-13 25 0m-8-7q11 3 13 15" fill="none" stroke="#ffd09a" strokeOpacity=".67" strokeWidth="1.3" strokeLinecap="round"/>
      </g>
      <path d="M64 129c-1-34 19-65 48-72 10-3 23-3 31 0 19-7 38 0 54 12 19 15 28 40 24 64l7 7-7 2 5 10-9-1c-8 28-36 45-74 46-35 1-69-13-76-40l-8 1 5-11-8 1 8-10Z" fill={fill('fur')} />
      <path d="M123 58q13-3 19-20 8 9 7 19 9-10 16-9-7 8-9 17c-2 15-4 29 0 44l12 24-38 1 5-26c2-13-7-34-12-50Z" fill={fill('cream')} />
      <path d="M77 132c7-8 19-12 32-12 13 0 26 5 34 14 10-9 24-13 38-12 17 0 30 9 35 20l8 4-8 4 3 8-8-1c-9 21-37 36-68 37-27 1-56-11-69-33l-8 2 4-9-7 1 6-9Z" fill={fill('cream')} />
      <path d={quiet ? 'M92 102q11 1 19-7m58 0q9 8 19 6' : happy ? 'M92 90q9-8 19-6m61 0q10-1 18 7' : 'M92 95q10-6 20-3m59-1q10-4 19 3'} fill="none" stroke="#74422f" strokeWidth="4.8" strokeLinecap="round" />
      {[105, 178].map((x, i) => <g key={x} transform={`translate(${x} ${eyeY}) rotate(${i ? 7 : -7})`}>
        <ellipse rx="17" ry={quiet ? 16 : 20} cy="-2" fill="#754027" />
        <ellipse rx="15" ry={quiet ? 14 : 18} fill="#fff6e7" />
        <ellipse cx={i ? -2 : 2} cy={happy ? 1 : 4} rx={quiet ? 9 : 11} ry={quiet ? 10 : 12} fill={fill('iris')} />
        <ellipse cx={i ? -2 : 2} cy={happy ? 1 : 4} rx="6.1" ry="7" fill="#20151a"/>
        <circle cx={i ? 0 : 4} cy={happy ? -3 : 0} r="3.15" fill="#fff" /><circle cx={i ? -5 : -1} cy="7" r="1.25" fill="#fff" />
      </g>)}
      {happy ? <>
        <path d="M99 149c11 8 24 12 43 12 19 0 34-4 47-13-5 19-21 44-45 44-24 0-40-21-45-43Z" fill="#492229"/>
        <path d="M124 176q19-10 38-1c-1 9-10 14-19 14-9 0-16-4-19-13Z" fill="#ed8d87"/>
        <path d="M108 154q35 16 73-1l-6 9q-32 12-61 0Z" fill="#fff3dd"/>
      </> : <path d={quiet ? 'M126 168q17-9 33 0' : 'M119 159q22 22 46 0'} fill="none" stroke="#674033" strokeWidth="3.4" strokeLinecap="round" />}
      <path d="M143 149v11" stroke="#734a3b" strokeWidth="2.4" strokeLinecap="round"/>
      <path d="M117 135c3-7 13-11 26-11 14 0 24 4 26 11 2 9-13 17-26 19-12-1-30-11-26-19Z" fill={fill('nose')} />
      <path d="M123 133q18-9 35-3" fill="none" stroke="#bd9180" strokeWidth="1.6" strokeLinecap="round" opacity=".64" />
      <g fill="#3b2429"><ellipse cx="127" cy="141" rx="4.5" ry="2.6"/><ellipse cx="158" cy="141" rx="4.5" ry="2.6"/></g>
      <g fill="#9c7664" opacity=".63"><circle cx="102" cy="146" r="1.2"/><circle cx="109" cy="151" r="1.1"/><circle cx="97" cy="152" r="1"/><circle cx="179" cy="147" r="1.2"/><circle cx="174" cy="152" r="1.1"/><circle cx="185" cy="153" r="1"/></g>
      {happy ? [false, true].map(right => <g key={String(right)} transform={right ? 'translate(220 203) rotate(24)' : 'translate(62 199) rotate(-24)'}>
        <path d="M-18 16c-8-8-9-19-8-26 1-5 7-6 10-2-1-11 1-17 7-17 4 0 5 5 7 9 0-10 3-14 8-13 5 1 6 6 5 14 5-6 10-5 13-1 3 5 1 11-2 17 4 13-5 29-18 30-9 1-17-4-22-11Z" fill={fill('cream')} stroke="#b47456" strokeWidth="1.2"/>
        <g fill="#986456"><ellipse cx="-2" cy="8" rx="11" ry="8"/><ellipse cx="-17" cy="-6" rx="3.2" ry="6" transform="rotate(-18 -17 -6)"/><ellipse cx="-8" cy="-14" rx="3.7" ry="6.4"/><ellipse cx="3" cy="-16" rx="3.8" ry="6.7"/><ellipse cx="14" cy="-11" rx="3.6" ry="5.7" transform="rotate(16 14 -11)"/></g>
      </g>) : <path d="M98 205q16-10 20 9l3 23q-1 15-19 15-18 0-18-10l7-28Zm84-1q-15-9-19 10l-3 22q1 16 19 16 18 0 17-11l-7-27Z" fill={fill('cream')} stroke="#b58469" strokeWidth="1.2"/>}
    </g>
  </svg>
}

const bottle = 'M113 45h60c1 12 5 19 18 30 11 9 16 19 16 34v77c0 16-9 24-23 24h-82c-15 0-23-8-23-24v-77c0-15 5-25 16-34 13-11 17-18 18-30Z'

export function HydrationTank({ fill, amount }: { fill: number; amount: number }) {
  const id = useId()
  const url = (part: string) => `url(#${id}-${part})`
  return <svg aria-hidden="true" viewBox="0 0 286 228" className="h-[209px] w-full max-w-[286px] overflow-visible">
    <defs>
      <clipPath id={`${id}-clip`}><path d={bottle} /></clipPath>
      <linearGradient id={`${id}-glass`} x2="100%" y2="90%"><stop stopColor="#6a708e" stopOpacity=".49" /><stop offset=".43" stopColor="#282538" stopOpacity=".76" /><stop offset="1" stopColor="var(--color-water-deep)" stopOpacity=".5" /></linearGradient>
      <linearGradient id={`${id}-liquid`} x1="5%" y1="0%" x2="95%" y2="13%"><stop stopColor="var(--color-brand-highlight)" /><stop offset=".57" stopColor="var(--color-brand)" /><stop offset="1" stopColor="var(--color-water-red)" /></linearGradient>
      <linearGradient id={`${id}-shade`} x2="0%" y2="100%"><stop stopColor="var(--color-water-red)" stopOpacity="0" /><stop offset="1" stopColor="var(--color-water-red)" stopOpacity=".57" /></linearGradient>
      <radialGradient id={`${id}-halo`}><stop stopColor="var(--color-brand-dark)" stopOpacity=".39" /><stop offset="1" stopColor="var(--color-water-red)" stopOpacity="0" /></radialGradient>
    </defs>
    <ellipse cx="143" cy="157" rx="134" ry="76" fill={url('halo')} opacity={fill ? .95 : .25} />
    <ellipse cx="143" cy="218" rx="57" ry="5" fill="var(--color-water-red)" opacity=".56" />
    <g fill="none" stroke="var(--color-water-blue)" strokeOpacity=".44">
      {[91, 115, 139, 163, 187].map((y, i) => <path key={y} d={`M${i % 2 ? 61 : 53} ${y}h${i % 2 ? 7 : 15}m150 0h${i % 2 ? 7 : 15}`} />)}
    </g>
    <path d={bottle} fill={url('glass')} />
    <g clipPath={url('clip')}>
      <g className="transition-transform duration-700 ease-out motion-reduce:transition-none" style={{ transform: `translateY(${fill ? 214 - fill * 143 : 225}px)` }}>
        <g key={amount} className="animate-water-slosh">
          <path d="M0 3C27 10 53-4 81 0s40 9 69 4 42-8 66-4 49 7 70-1v182H0Z" fill={url('liquid')} />
          <path d="M0 3C27 10 53-4 81 0s40 9 69 4 42-8 66-4 49 7 70-1" fill="none" stroke="var(--color-water-wave)" strokeWidth="2.5" />
          <path d="M0 17c36 5 61 1 90-5s41-3 69 1 71-1 127-5v175H0Z" fill={url('shade')} />
          <g fill="#ffd5df" opacity=".49"><circle cx="144" cy="20" r="2"/><circle cx="116" cy="57" r="2.8"/><circle cx="172" cy="72" r="2.1"/><circle cx="161" cy="42" r="1.5"/><circle cx="146" cy="91" r="2.6"/><circle cx="181" cy="26" r="1.6"/></g>
        </g>
      </g>
      <path d="M92 176v-66q0-15 13-27M194 121v63" stroke="#ffe5ee" strokeOpacity=".23" strokeWidth="5" strokeLinecap="round" fill="none" />
    </g>
    <path d={bottle} fill="none" stroke="#a3a4bc" strokeOpacity=".63" strokeWidth="2" />
    <rect x="112" y="22" width="62" height="19" rx="5" fill="#404352" stroke="#85879d" strokeWidth="1.6" />
    <rect x="116" y="25" width="54" height="11" rx="3" fill="#232532" stroke="#63657b" />
    <path d="M113 47h60" stroke="#9395a7" strokeOpacity=".54" strokeWidth="2" />
  </svg>
}