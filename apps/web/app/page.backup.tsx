export default function Home() {
  return <main className="shell">
    <header className="header"><div className="brand-mark">IQA</div><div><strong>INTELLIGENCE QUOTIENT ACADEMY</strong><small>Hybrid CBT Examination Platform</small></div><span className="status">Local-first</span></header>
    <section className="hero"><p className="eyebrow">EXAMINATION MANAGEMENT</p><h1>Welcome to IQA CBT</h1><p>Secure computer-based examinations, results and performance reporting.</p>
      <div className="tiles">
        <a className="tile" href="/student"><b>Student portal</b><span>Access assigned examinations and results →</span></a>
        <a className="tile" href="/admin"><b>Administration</b><span>Manage exams, questions and candidates →</span></a>
      </div>
    </section>
    <footer>Green and white identity · School local server + cloud</footer>
  </main>;
}
