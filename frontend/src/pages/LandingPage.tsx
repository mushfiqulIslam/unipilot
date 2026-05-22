import { Link } from 'react-router-dom';

export function LandingPage() {
  return (
    <div style={{ background: '#0f0f1a', minHeight: '100vh', color: '#fff', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>

      {/* ── NAVBAR ─────────────────────────────────────────────────────── */}
      <nav style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '18px 48px', borderBottom: '1px solid #1e1e3a', position: 'sticky',
        top: 0, background: 'rgba(15,15,26,0.95)', backdropFilter: 'blur(8px)', zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 22, fontWeight: 800, color: '#7c6fff' }}>🎓</span>
          <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.5px' }}>UniPilot</span>
          <span style={{
            fontSize: 11, background: '#1e1e3a', color: '#7c6fff',
            padding: '2px 8px', borderRadius: 999, fontWeight: 600, marginLeft: 6,
          }}>BETA</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <a href="#problem" style={{ color: '#9999bb', textDecoration: 'none', fontSize: 14 }}>Problem</a>
          <a href="#solution" style={{ color: '#9999bb', textDecoration: 'none', fontSize: 14 }}>Solution</a>
          <a href="#data" style={{ color: '#9999bb', textDecoration: 'none', fontSize: 14 }}>Data</a>
          <Link to="/dashboard" style={{
            background: '#7c6fff', color: '#fff', padding: '8px 20px',
            borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 700,
          }}>
            Try Demo →
          </Link>
        </div>
      </nav>

      {/* ── HERO ────────────────────────────────────────────────────────── */}
      <section style={{ textAlign: 'center', padding: '96px 24px 72px' }}>
        <div style={{
          display: 'inline-block', background: '#1a1a2e', border: '1px solid #7c6fff33',
          color: '#7c6fff', fontSize: 12, fontWeight: 700, padding: '5px 14px',
          borderRadius: 999, marginBottom: 28, letterSpacing: 1,
        }}>
          DIGIVISIO 2030 · LEARNING FUTURES HACKATHON · AALTO UNIVERSITY
        </div>

        <h1 style={{
          fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 900,
          lineHeight: 1.1, marginBottom: 24, letterSpacing: '-2px',
        }}>
          The AI copilot that<br />
          <span style={{ color: '#7c6fff' }}>catches students</span><br />
          before they drop out.
        </h1>

        <p style={{
          fontSize: 18, color: '#9999bb', maxWidth: 560, margin: '0 auto 40px',
          lineHeight: 1.7,
        }}>
          Finnish universities already hold all the data needed to identify at-risk students.
          UniPilot is the first product that acts on it — in real time, for every student.
        </p>

        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/dashboard" style={{
            background: '#7c6fff', color: '#fff', padding: '14px 32px',
            borderRadius: 10, textDecoration: 'none', fontSize: 16, fontWeight: 700,
            boxShadow: '0 0 32px #7c6fff44',
          }}>
            Try the Prototype →
          </Link>
          <a href="#solution" style={{
            background: 'transparent', color: '#fff', padding: '14px 32px',
            borderRadius: 10, textDecoration: 'none', fontSize: 16, fontWeight: 600,
            border: '1.5px solid #2a2a4a',
          }}>
            See How It Works
          </a>
        </div>

        {/* Live badge */}
        <div style={{ marginTop: 40, color: '#555577', fontSize: 13 }}>
          <span style={{ display: 'inline-block', width: 8, height: 8, background: '#00cc88', borderRadius: '50%', marginRight: 8, animation: 'pulse 2s infinite' }} />
          Live on AWS · Built in 48 hours · Real Digivisio 2030 data
        </div>
      </section>

      {/* ── PROBLEM ─────────────────────────────────────────────────────── */}
      <section id="problem" style={{ padding: '80px 48px', background: '#0a0a15' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <div style={{ color: '#7c6fff', fontSize: 12, fontWeight: 700, letterSpacing: 2, marginBottom: 12 }}>THE PROBLEM</div>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: 800, marginBottom: 16, letterSpacing: '-1px' }}>
              Students are falling behind.<br />Universities aren't noticing.
            </h2>
            <p style={{ color: '#9999bb', fontSize: 16, maxWidth: 520, margin: '0 auto' }}>
              Three problems. All solvable. All invisible until it's too late.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
            {[
              {
                stat: '1 in 3',
                label: 'Finnish university students',
                sub: 'experience anxiety or depression',
                source: 'THL KOTT 2021',
                color: '#ff6b6b',
                icon: '😰',
              },
              {
                stat: '27%',
                label: 'of Finnish students',
                sub: 'do not graduate on time',
                source: 'OECD Education at a Glance 2024',
                color: '#ffaa00',
                icon: '📉',
              },
              {
                stat: '86%',
                label: 'of students',
                sub: 'use AI with no structure or guidance',
                source: 'Digital Education Council 2024',
                color: '#7c6fff',
                icon: '🤖',
              },
            ].map((item, i) => (
              <div key={i} style={{
                background: '#13131f', border: '1px solid #1e1e3a',
                borderRadius: 16, padding: '32px 28px',
                borderTop: `3px solid ${item.color}`,
              }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>{item.icon}</div>
                <div style={{ fontSize: 56, fontWeight: 900, color: item.color, lineHeight: 1, marginBottom: 8 }}>
                  {item.stat}
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 4 }}>{item.label}</div>
                <div style={{ fontSize: 14, color: '#9999bb', marginBottom: 16 }}>{item.sub}</div>
                <div style={{ fontSize: 11, color: '#55557a', borderTop: '1px solid #1e1e3a', paddingTop: 12 }}>
                  {item.source}
                </div>
              </div>
            ))}
          </div>

          {/* Callout */}
          <div style={{
            marginTop: 32, background: 'linear-gradient(135deg, #1a1a2e, #16213e)',
            border: '1px solid #7c6fff44', borderRadius: 16, padding: '28px 36px',
            display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap',
          }}>
            <div style={{ fontSize: 40 }}>💡</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>
                The irony: The data already exists.
              </div>
              <div style={{ fontSize: 15, color: '#9999bb' }}>
                Finland invested <strong style={{ color: '#7c6fff' }}>€43.8M</strong> in Digivisio 2030 — a national data infrastructure connecting 37+ universities.
                Study rights, completed credits, degree requirements — all there. Nobody has built a student-facing tool on top of it. Until now.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SOLUTION ────────────────────────────────────────────────────── */}
      <section id="solution" style={{ padding: '80px 48px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 64 }}>
            <div style={{ color: '#7c6fff', fontSize: 12, fontWeight: 700, letterSpacing: 2, marginBottom: 12 }}>THE SOLUTION</div>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: 800, marginBottom: 16, letterSpacing: '-1px' }}>
              Five layers. One goal.<br />
              <span style={{ color: '#7c6fff' }}>Graduation.</span>
            </h2>
            <p style={{ color: '#9999bb', fontSize: 16, maxWidth: 520, margin: '0 auto' }}>
              UniPilot intervenes at the right moment, with the right information, in the right way.
            </p>
          </div>

          {/* 5 steps */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {[
              {
                num: '01',
                icon: '🚨',
                title: 'At-Risk Early Warning',
                color: '#ff6b6b',
                when: 'Week 1 of every semester',
                what: 'UniPilot calculates each student\'s credit pace vs. their study right expiry. Students who are behind receive a clear, actionable message: "You need 18 credits this semester to stay on track." Not a generic reminder — a personal number.',
                data: 'study_right + completed_credit + degree_programme',
                cta: null,
              },
              {
                num: '02',
                icon: '📋',
                title: 'Assignment Readiness Engine',
                color: '#ffaa00',
                when: 'When a student opens an assignment',
                what: 'Teacher writes one paragraph about what the assignment tests. UniPilot combines that with the student\'s academic record and generates a personalized topic list — showing exactly what THIS student needs to learn, based on what they already know.',
                data: 'course_unit + assessment_item + teacher description + Bedrock AI',
                cta: null,
              },
              {
                num: '03',
                icon: '🤖',
                title: 'AI Learning Sidebar',
                color: '#7c6fff',
                when: 'While studying',
                what: 'A persistent AI guide that uses the Socratic method — never giving direct answers, always asking questions that lead students to discover the answer themselves. It builds real understanding, not copy-paste confidence.',
                data: 'Amazon Bedrock · Claude 3 Haiku',
                cta: '/study',
              },
              {
                num: '04',
                icon: '✅',
                title: 'Readiness Check',
                color: '#00cc88',
                when: 'Before starting the assignment',
                what: 'A short conversational assessment — no grades, no fail state, only encouragement. STRONG → start the assignment. PARTIAL → review one topic first. WEAK → 30 minutes of focused study. The student always has a next step.',
                data: 'Conversational AI · No fail state by design',
                cta: null,
              },
              {
                num: '05',
                icon: '📈',
                title: 'Progress Loop',
                color: '#00aaff',
                when: 'After every completed credit',
                what: 'The graduation estimate recalculates automatically. A streak counter tracks weekly momentum. Positive psychology — validated by the #1 bookmarked course on Opin.fi: Positiivinen Psykologia — drives sustained engagement.',
                data: 'completed_credit updates → graduation recalculation',
                cta: '/dashboard',
              },
            ].map((step, i) => (
              <div key={i} style={{
                background: '#13131f', border: '1px solid #1e1e3a',
                borderRadius: 16, padding: '28px 32px',
                display: 'grid', gridTemplateColumns: '64px 1fr auto',
                gap: 24, alignItems: 'start',
              }}>
                {/* Number */}
                <div style={{
                  width: 56, height: 56, borderRadius: 14,
                  background: `${step.color}18`, border: `2px solid ${step.color}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 24, flexShrink: 0,
                }}>
                  {step.icon}
                </div>

                {/* Content */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: 11, fontWeight: 800, color: step.color,
                      letterSpacing: 1,
                    }}>
                      LAYER {step.num}
                    </span>
                    <span style={{
                      fontSize: 11, color: '#55557a', background: '#1a1a2e',
                      padding: '2px 10px', borderRadius: 999,
                    }}>
                      {step.when}
                    </span>
                  </div>
                  <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 10, color: '#fff' }}>{step.title}</h3>
                  <p style={{ fontSize: 14, color: '#9999bb', lineHeight: 1.7, marginBottom: 12 }}>{step.what}</p>
                  <div style={{ fontSize: 12, color: '#55557a', fontFamily: 'monospace', background: '#0f0f1a', padding: '4px 10px', borderRadius: 6, display: 'inline-block' }}>
                    {step.data}
                  </div>
                </div>

                {/* CTA */}
                {step.cta && (
                  <Link to={step.cta} style={{
                    background: '#1a1a2e', border: `1px solid ${step.color}44`,
                    color: step.color, padding: '8px 16px', borderRadius: 8,
                    textDecoration: 'none', fontSize: 13, fontWeight: 600,
                    whiteSpace: 'nowrap', flexShrink: 0,
                  }}>
                    Try it →
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── DATA INFRASTRUCTURE ─────────────────────────────────────────── */}
      <section id="data" style={{ padding: '80px 48px', background: '#0a0a15' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <div style={{ color: '#7c6fff', fontSize: 12, fontWeight: 700, letterSpacing: 2, marginBottom: 12 }}>DATA INFRASTRUCTURE</div>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: 800, marginBottom: 16, letterSpacing: '-1px' }}>
              Built on Finland's national<br />
              <span style={{ color: '#7c6fff' }}>education data layer.</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, marginBottom: 32 }}>
            {[
              {
                icon: '🏛️',
                title: 'Digivisio 2030',
                desc: 'Finnish government initiative connecting 37+ universities through a shared data standard. €43.8M investment. UniPilot is built directly on this infrastructure.',
                tag: 'Government-backed',
                color: '#7c6fff',
              },
              {
                icon: '📊',
                title: 'HEDS Schema',
                desc: 'Higher Education Data Standard. Defines every academic record: study rights, completed credits, degree programmes, course units, assessment items.',
                tag: '380 records in demo',
                color: '#00aaff',
              },
              {
                icon: '🔍',
                title: 'Opin.fi Platform',
                desc: 'Finland\'s national course search platform. 69,341 searches · 160,764 views. #1 search term: "tekoäly" (AI) — 618 times. Students are already looking for this.',
                tag: 'Aug 2025 – May 2026',
                color: '#00cc88',
              },
            ].map((item, i) => (
              <div key={i} style={{
                background: '#13131f', border: '1px solid #1e1e3a',
                borderRadius: 16, padding: '28px',
              }}>
                <div style={{ fontSize: 32, marginBottom: 16 }}>{item.icon}</div>
                <div style={{
                  display: 'inline-block', fontSize: 11, fontWeight: 700,
                  color: item.color, background: `${item.color}18`,
                  padding: '3px 10px', borderRadius: 999, marginBottom: 12,
                }}>
                  {item.tag}
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 10 }}>{item.title}</h3>
                <p style={{ fontSize: 14, color: '#9999bb', lineHeight: 1.7 }}>{item.desc}</p>
              </div>
            ))}
          </div>

          {/* HEDS entity table */}
          <div style={{ background: '#13131f', border: '1px solid #1e1e3a', borderRadius: 16, padding: '28px 32px' }}>
            <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 20, color: '#7c6fff' }}>HEDS Data UniPilot Uses</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              {[
                { entity: 'study_right', use: 'Expiry date → risk calculation' },
                { entity: 'completed_credit', use: 'Credits earned → pace + known topics' },
                { entity: 'degree_programme', use: 'Total credits required' },
                { entity: 'course_unit', use: 'Course name + structure' },
                { entity: 'assessment_item', use: 'Assignment type + credit weight' },
                { entity: 'organisation_learner', use: 'Student ↔ university link' },
              ].map((row, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <code style={{ fontSize: 12, color: '#7c6fff', background: '#0f0f1a', padding: '3px 8px', borderRadius: 4 }}>
                    {row.entity}
                  </code>
                  <span style={{ fontSize: 12, color: '#9999bb' }}>{row.use}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── TARGET USER ─────────────────────────────────────────────────── */}
      <section style={{ padding: '80px 48px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'center' }}>
            <div>
              <div style={{ color: '#7c6fff', fontSize: 12, fontWeight: 700, letterSpacing: 2, marginBottom: 12 }}>TARGET USER</div>
              <h2 style={{ fontSize: 'clamp(24px, 3vw, 40px)', fontWeight: 800, marginBottom: 20, letterSpacing: '-1px' }}>
                The Almost-Dropout.
              </h2>
              <p style={{ fontSize: 15, color: '#9999bb', lineHeight: 1.8, marginBottom: 24 }}>
                Still enrolled. Still reachable. But quietly drifting behind their credit pace — with a study right expiry getting closer.
              </p>
              <p style={{ fontSize: 15, color: '#9999bb', lineHeight: 1.8, marginBottom: 32 }}>
                Not failing. Not quitting. Just stuck. This is the highest-value intervention target — and the window to reach them is <strong style={{ color: '#fff' }}>Week 1 of semester</strong>.
              </p>
              <Link to="/dashboard" style={{
                display: 'inline-block', background: '#7c6fff', color: '#fff',
                padding: '12px 28px', borderRadius: 10, textDecoration: 'none',
                fontSize: 15, fontWeight: 700,
              }}>
                See Their Dashboard →
              </Link>
            </div>

            {/* Student card */}
            <div style={{ background: '#13131f', border: '1px solid #1e1e3a', borderRadius: 20, padding: '32px', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: 'linear-gradient(90deg, #ff6b6b, #7c6fff)' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
                <div style={{
                  width: 52, height: 52, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #7c6fff, #ff6b6b)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 22, fontWeight: 800,
                }}>M</div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>Matti Virtanen</div>
                  <div style={{ color: '#9999bb', fontSize: 13 }}>BSc Computer Science · Year 4</div>
                </div>
                <div style={{
                  marginLeft: 'auto', background: '#ff6b6b18', border: '1px solid #ff6b6b44',
                  color: '#ff6b6b', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700,
                }}>
                  🔴 High Risk
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
                  <span style={{ color: '#9999bb' }}>Credits completed</span>
                  <span style={{ fontWeight: 700 }}>5 / 180</span>
                </div>
                <div style={{ background: '#1a1a2e', borderRadius: 6, height: 8, overflow: 'hidden' }}>
                  <div style={{ width: '3%', background: '#ff6b6b', height: '100%', borderRadius: 6 }} />
                </div>
              </div>

              {[
                { label: 'Study right expires', value: 'July 2025', warn: true },
                { label: 'At current pace', value: 'Graduation: Unlikely', warn: true },
                { label: 'Credits needed this semester', value: '175 credits', warn: true },
              ].map((row, i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between', padding: '10px 0',
                  borderBottom: i < 2 ? '1px solid #1e1e3a' : 'none', fontSize: 14,
                }}>
                  <span style={{ color: '#9999bb' }}>{row.label}</span>
                  <span style={{ color: row.warn ? '#ff6b6b' : '#fff', fontWeight: 600 }}>{row.value}</span>
                </div>
              ))}

              <div style={{ marginTop: 20, background: '#0f3460', borderRadius: 10, padding: '14px 16px' }}>
                <div style={{ fontSize: 12, color: '#7c6fff', fontWeight: 700, marginBottom: 4 }}>UniPilot says:</div>
                <div style={{ fontSize: 13, color: '#c8c8ff' }}>
                  "Let's start with Introduction to Programming. I've built your study plan — you need to review 3 topics before starting."
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── BUSINESS MODEL ──────────────────────────────────────────────── */}
      <section style={{ padding: '80px 48px', background: '#0a0a15' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <div style={{ color: '#7c6fff', fontSize: 12, fontWeight: 700, letterSpacing: 2, marginBottom: 12 }}>BUSINESS MODEL</div>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: 800, letterSpacing: '-1px' }}>
              Simple pricing.<br /><span style={{ color: '#7c6fff' }}>Compelling ROI.</span>
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20, marginBottom: 32 }}>
            {[
              { num: '€5', label: 'per student / year', sub: 'B2B — universities pay', color: '#7c6fff' },
              { num: '€100K', label: 'Aalto alone', sub: '20,000 students', color: '#00aaff' },
              { num: '€1.85M', label: 'All 37 Finnish HEIs', sub: 'Annual Recurring Revenue', color: '#00cc88' },
              { num: '50×', label: 'ROI for universities', sub: '1 dropout prevention pays for 1,000 licenses', color: '#ffaa00' },
            ].map((item, i) => (
              <div key={i} style={{
                background: '#13131f', border: '1px solid #1e1e3a',
                borderRadius: 16, padding: '28px 24px', textAlign: 'center',
              }}>
                <div style={{ fontSize: 44, fontWeight: 900, color: item.color, lineHeight: 1, marginBottom: 8 }}>{item.num}</div>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>{item.label}</div>
                <div style={{ fontSize: 12, color: '#55557a' }}>{item.sub}</div>
              </div>
            ))}
          </div>

          <div style={{
            background: 'linear-gradient(135deg, #1a1a2e, #16213e)',
            border: '1px solid #7c6fff33', borderRadius: 16, padding: '28px 36px',
            display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap',
          }}>
            <div style={{ fontSize: 36 }}>💰</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>The dropout ROI story</div>
              <div style={{ fontSize: 14, color: '#9999bb' }}>
                1 prevented dropout = <strong style={{ color: '#00cc88' }}>€5,000 – €15,000</strong> recovered tuition revenue.
                At €5/student/year, that single prevention pays for <strong style={{ color: '#fff' }}>1,000 student licenses</strong>.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────────────── */}
      <section style={{ padding: '96px 48px', textAlign: 'center' }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 52px)', fontWeight: 900, marginBottom: 20, letterSpacing: '-1.5px' }}>
            See it working<br />
            <span style={{ color: '#7c6fff' }}>on real data.</span>
          </h2>
          <p style={{ fontSize: 16, color: '#9999bb', marginBottom: 40, lineHeight: 1.7 }}>
            The prototype runs on real Digivisio 2030 / HEDS data.
            Real students, real courses, real academic records from Finnish universities.
          </p>
          <Link to="/dashboard" style={{
            display: 'inline-block', background: '#7c6fff', color: '#fff',
            padding: '16px 40px', borderRadius: 12, textDecoration: 'none',
            fontSize: 18, fontWeight: 800, boxShadow: '0 0 48px #7c6fff55',
            letterSpacing: '-0.3px',
          }}>
            Open the Demo →
          </Link>
          <div style={{ marginTop: 24, color: '#55557a', fontSize: 13 }}>
            No login required · Built at Aalto University Hackathon 2026
          </div>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────────── */}
      <footer style={{
        borderTop: '1px solid #1e1e3a', padding: '24px 48px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: 12, color: '#55557a', fontSize: 13,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: '#7c6fff', fontWeight: 800 }}>🎓 UniPilot</span>
          <span>· Team Pilot · Learning Futures Hackathon 2026</span>
        </div>
        <div>Built on Digivisio 2030 · Amazon Bedrock · React · AWS Lambda</div>
      </footer>

    </div>
  );
}
