// Lightweight diagrams, drawn in the page. No remote image or script.
export function CommercialAcIllustration({ cassette }: { cassette: boolean }) {
  return <svg viewBox="0 0 400 290" className="mx-auto block w-full max-w-[380px]" role="img"
    aria-label={cassette ? "איור של מזגן קסטה מרובע עם סבכה במרכז ופתחי אוויר בצדדים" : "איור של חדר ישיבות עם יחידת מיזוג בתקרה"}>
    <defs>
      <linearGradient id="panel" x2="0.8" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#b7d8e4"/></linearGradient>
      <linearGradient id="air" x2="0" y2="1"><stop stopColor="#54f6e0"/><stop offset="1" stopColor="#54f6e0" stopOpacity=".02"/></linearGradient>
      <pattern id="ceiling" width="94" height="94" patternUnits="userSpaceOnUse" patternTransform="matrix(1 .42 -1 .42 200 30)">
        <path d="M94 0H0V94" stroke="#91d2da" strokeOpacity=".25" strokeWidth="2" fill="none"/>
      </pattern>
    </defs>
    <path fill="url(#ceiling)" d="M0 0H400V120L200 205 0 120Z"/>
    <g transform={cassette ? "translate(200 110)" : "translate(200 64) scale(.68)"}>
      <path d="M-155 -11 0 -78 155 -11V2L0 70 -155 2Z" fill="#749aae"/>
      <g transform="matrix(1 .44 -1 .44 0 -68)">
        <rect width="156" height="156" rx="9" fill="url(#panel)" stroke="#ecfeff" strokeWidth="2"/>
        {[0,90,180,270].map(angle=><g key={angle} transform={`rotate(${angle} 78 78)`}>
          <path d="M16 10H140L131 22H25Z" fill="#19384e"/>
          <path d="M24 16H132" stroke="#6c9bb5" strokeWidth="2"/>
        </g>)}
        <rect x="29" y="29" width="98" height="98" rx="4" fill="#678da0"/>
        {Array.from({length:19},(_,i)=><path key={i} d={`M32 ${33+5*i}h92`} stroke="#d7e8f2" strokeWidth="3"/>)}
        <circle cx="144" cy="144" r="4" fill="#008879"/>
      </g>
      {[-1,1].map(sign=><g key={sign} transform={`scale(${sign} 1)`} fill="none" stroke="url(#air)" strokeWidth="3.5" strokeLinecap="round">
        {[0,1,2,3].map(i=><path key={i} d={`M${37+i*24} ${58-i*10}q5 62 78 93`}/>)}
      </g>)}
    </g>
    {!cassette && <g>
      <path d="M14 225 195 153 386 224 205 290Z" fill="#164964"/>
      {[110,192,274].map(x=><g key={x} transform={`translate(${x} 137)`}><rect rx="9" width="44" height="68" fill="#4acbbf"/><path d="M22 66v29" stroke="#80adb9" strokeWidth="6"/></g>)}
      <path d="M94 207v45m210-45v45" stroke="#6086a0" strokeWidth="9"/>
      <path d="M51 218 126 174H276L349 218V227H51Z" fill="#7d9eaf"/>
      <path d="M51 218 126 174H276L349 218Z" fill="url(#panel)"/>
      <path d="M169 203h61l-4-7h-52Z" fill="#7794a9"/>
      <rect x="171" y="165" width="57" height="33" rx="3" fill="#16344a" stroke="#e2faff" strokeWidth="2"/>
      <circle cx="200" cy="182" r="4" fill="#46d8c8"/>
      {[95,248].map(x=><rect key={x} x={x} y="206" width="55" height="57" rx="10" fill="#2b8292" stroke="#71e5dd" strokeWidth="2"/>)}
    </g>}
  </svg>;
}
