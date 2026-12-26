export default function StatsStrip({values}:{values:string[]}) {
  return <div className="ch-stats" id="ch-stats">
    <div className="ch-stats-grid">
      {["Years of legacy","Members & alumni","Workshops & sessions","Science club in South Asia"].map((name,i)=>
        <div className="ch-stat" key={name}><b>{values[i]}</b><span>{name}</span></div>)}
    </div>
  </div>
}
