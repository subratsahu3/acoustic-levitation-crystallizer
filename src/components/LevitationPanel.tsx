import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Radio, RotateCcw, Sparkles } from 'lucide-react';
import {
  DRUG_COMPOUNDS,
  createDefaultLevitationParams,
  levitationResultToCsv,
  simulateAcousticCrystallization,
  type DrugCompoundId,
  type LevitationParams,
} from '../models/levitationModel';
import { ScientificPlot } from './ScientificPlot';
import { downloadTextFile, setupHiDpiCanvas, useElementWidth } from '../utils/ioUtils';

export function LevitationPanel() {
  const [params, setParams] = useState<LevitationParams>(() => createDefaultLevitationParams());
  const result = useMemo(() => simulateAcousticCrystallization(params), [params]);
  const spec = DRUG_COMPOUNDS[params.compound];

  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useElementWidth(boxRef, 680);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const h = 280;
    const ctx = setupHiDpiCanvas(canvas, width, h);
    if (!ctx) return;

    ctx.fillStyle = '#060a12';
    ctx.fillRect(0, 0, width, h);

    // Transducer (top) & Reflector (bottom)
    const cx = width / 2;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 110, 14, 220, 22);
    ctx.fillRect(cx - 110, h - 36, 220, 22);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 110, 14, 220, 22);
    ctx.strokeRect(cx - 110, h - 36, 220, 22);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`ULTRASONIC TRANSDUCER (${params.frequencyKhz} kHz)`, cx, 29);
    ctx.fillText('CONCAVE ACOUSTIC REFLECTOR', cx, h - 21);

    // Standing wave pressure field visualization
    const waveTop = 44;
    const waveBot = h - 44;
    const waveH = waveBot - waveTop;
    const nodes = 5;
    for (let y = waveTop; y <= waveBot; y += 2) {
      const norm = (y - waveTop) / waveH;
      const pSq = Math.pow(Math.cos(norm * Math.PI * nodes), 2);
      const alpha = 0.04 + 0.16 * pSq;
      ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
      ctx.fillRect(cx - 140, y, 280, 2);
    }

    // Gor'kov potential curve on the left
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let y = waveTop; y <= waveBot; y += 2) {
      const norm = (y - waveTop) / waveH;
      const uVal = Math.pow(Math.cos(norm * Math.PI * nodes), 2) - 0.5;
      const px = 95 + uVal * 55;
      if (y === waveTop) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#a78bfa';
    ctx.textAlign = 'left';
    ctx.fillText("Gor'kov U(z)", 24, 58);

    // Levitated droplet at middle pressure node (z = 0.5)
    const dropY = result.isStablyLevitated ? waveTop + waveH * 0.5 : waveBot - 16;
    const rx = 20 * params.dropletRadiusMm * Math.sqrt(result.aspectRatio);
    const ry = (20 * params.dropletRadiusMm) / Math.sqrt(result.aspectRatio);

    const grad = ctx.createRadialGradient(cx - 4, dropY - 4, 2, cx, dropY, Math.max(rx, ry) + 6);
    grad.addColorStop(0, '#bae6fd');
    grad.addColorStop(0.55, '#38bdf8');
    grad.addColorStop(1, 'rgba(52, 211, 153, 0.75)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, dropY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw crystal nuclei inside droplet
    ctx.fillStyle = '#fde68a';
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const nx = cx + Math.cos(ang) * rx * 0.42;
      const ny = dropY + Math.sin(ang) * ry * 0.42;
      ctx.fillRect(nx - 1.5, ny - 1.5, 3, 3);
    }

    ctx.fillStyle = result.isStablyLevitated ? '#34d399' : '#fb7185';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      result.isStablyLevitated
        ? `NODE LOCKED | F_rad/mg = ${result.radiationForceToGravity.toFixed(2)}x`
        : `DROPPED TO REFLECTOR | Increase SPL > ${params.soundPressureDb} dB`,
      cx + rx + 18,
      dropY + 4
    );
  }, [width, params, result]);

  return (
    <div className="module-grid">
      <aside className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              <Radio size={17} />
              Levitator &amp; API Controls
            </h2>
            <p className="panel-subtitle">Standing-wave Gor&apos;kov trap parameters</p>
          </div>
        </div>

        <div className="control-group">
          <label className="control-label">Pharmaceutical API</label>
          <select
            value={params.compound}
            onChange={(e) => setParams((p) => ({ ...p, compound: e.target.value as DrugCompoundId }))}
          >
            {Object.values(DRUG_COMPOUNDS).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Ultrasonic Frequency</span>
            <span className="control-value">{params.frequencyKhz} kHz</span>
          </div>
          <input
            type="range"
            min={24}
            max={60}
            step={1}
            value={params.frequencyKhz}
            onChange={(e) => setParams((p) => ({ ...p, frequencyKhz: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Sound Pressure Level (SPL)</span>
            <span className="control-value">{params.soundPressureDb} dB</span>
          </div>
          <input
            type="range"
            min={148}
            max={168}
            step={0.5}
            value={params.soundPressureDb}
            onChange={(e) => setParams((p) => ({ ...p, soundPressureDb: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Droplet Radius</span>
            <span className="control-value">{params.dropletRadiusMm.toFixed(2)} mm</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.2}
            step={0.05}
            value={params.dropletRadiusMm}
            onChange={(e) => setParams((p) => ({ ...p, dropletRadiusMm: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Chamber Temperature</span>
            <span className="control-value">{params.temperatureC} °C</span>
          </div>
          <input
            type="range"
            min={18}
            max={45}
            step={1}
            value={params.temperatureC}
            onChange={(e) => setParams((p) => ({ ...p, temperatureC: Number(e.target.value) }))}
          />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Solvent Airflow Sweep</span>
            <span className="control-value">{params.solventAirflowMs.toFixed(2)} m/s</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={0.8}
            step={0.05}
            value={params.solventAirflowMs}
            onChange={(e) => setParams((p) => ({ ...p, solventAirflowMs: Number(e.target.value) }))}
          />
        </div>

        <div className="panel" style={{ background: 'var(--bg-card)', marginBottom: '0.85rem', padding: '0.75rem' }}>
          <div className="kpi-label">Polymorph Target</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--accent-emerald)', marginTop: '0.2rem' }}>
            {spec.targetPolymorph}
          </div>
          <div className="kpi-label" style={{ marginTop: '0.5rem' }}>Suppressed Defect Form</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
            {spec.unwantedPolymorph}
          </div>
        </div>

        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => downloadTextFile('levitation_crystallization.csv', levitationResultToCsv(result))}
          >
            <Download size={14} />
            Export CSV
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setParams(createDefaultLevitationParams())}
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </aside>

      <section className="canvas-stack">
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Acoustic Force / mg</div>
            <div className="kpi-value">{result.radiationForceToGravity.toFixed(2)}×</div>
            <div className="kpi-sub">λ/2 = {result.nodeSpacingMm.toFixed(2)} mm</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Levitated Purity</div>
            <div className="kpi-value">{result.finalLevitatedPurityPct.toFixed(1)}%</div>
            <div className="kpi-sub">vs {result.finalVialPurityPct.toFixed(1)}% Glass Vial</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Wall-Defect Reduction</div>
            <div className="kpi-value">{result.defectReductionPct.toFixed(1)}%</div>
            <div className="kpi-sub">Aspect Ratio {result.aspectRatio.toFixed(2)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Bioavailability Gain</div>
            <div className="kpi-value">+{result.bioavailabilityGainPct}%</div>
            <div className="kpi-sub">{spec.levitatedBioavailabilityPct}% AUC target</div>
          </div>
        </div>

        <div className="canvas-box">
          <div className="panel-header" style={{ marginBottom: '0.55rem' }}>
            <div>
              <h3 className="panel-title">
                <Sparkles size={16} />
                Standing-Wave Acoustic Trap &amp; Droplet Equilibrium
              </h3>
              <p className="panel-subtitle">
                Benchtop microgravity-like containerless crystallization node
              </p>
            </div>
            <span className={`badge ${result.isStablyLevitated ? 'badge-ok' : 'badge-err'}`}>
              {result.isStablyLevitated ? 'STABLY LEVITATED' : 'TRAP COLLAPSED'}
            </span>
          </div>
          <div className="canvas-wrapper" ref={boxRef}>
            <canvas ref={canvasRef} style={{ height: '280px' }} />
          </div>
        </div>

        <ScientificPlot
          title="Target Polymorph Yield: Containerless Levitation vs. Glass Vial"
          subtitle="Classical Nucleation Theory kinetic yield over 45-minute evaporative supersaturation"
          xLabel="Evaporation Time (min)"
          yLabel="Target Polymorph (%)"
          exportFilename="polymorph_yield.png"
          series={[
            {
              label: 'Acoustic Levitation (%)',
              x: result.timeMin,
              y: result.levitatedTargetPurityPct,
              color: '#34d399',
              lineWidth: 2.2,
            },
            {
              label: 'Glass Vial Control (%)',
              x: result.timeMin,
              y: result.vialTargetPurityPct,
              color: '#fb7185',
              dashed: true,
            },
          ]}
        />

        <ScientificPlot
          title="Simulated USP Dissolution & Bioavailability Profile"
          subtitle="Cumulative drug release (%) comparing levitated polymorph vs. vial-seeded control"
          xLabel="Dissolution Time (min)"
          yLabel="Released Drug (%)"
          exportFilename="dissolution_profile.png"
          series={[
            {
              label: 'Levitated Crystal Batch',
              x: result.dissolutionTimeMin,
              y: result.levitatedDissolutionPct,
              color: '#38bdf8',
              mode: 'area',
            },
            {
              label: 'Conventional Glass Vial',
              x: result.dissolutionTimeMin,
              y: result.vialDissolutionPct,
              color: '#fbbf24',
              dashed: true,
            },
          ]}
        />
      </section>
    </div>
  );
}
