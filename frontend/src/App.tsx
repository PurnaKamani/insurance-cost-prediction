import { FormEvent, useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import { AnimatedCurrency } from "./components/AnimatedCurrency";
import { RiskSculpture } from "./components/RiskSculpture";
import { PredictionInput, PredictionResult, Region, RiskTier, Sex } from "./types";

const DEFAULT_INPUT: PredictionInput = {
  age: 34,
  sex: "female",
  bmi: 24.4,
  children: 1,
  smoker: false,
  region: "northwest",
};

const PRESETS: { label: string; input: PredictionInput }[] = [
  {
    label: "Young Non-Smoker",
    input: { age: 26, sex: "female", bmi: 22.1, children: 0, smoker: false, region: "northeast" },
  },
  {
    label: "Family Baseline",
    input: { age: 41, sex: "male", bmi: 27.8, children: 2, smoker: false, region: "southwest" },
  },
  {
    label: "High-Risk Profile",
    input: { age: 52, sex: "male", bmi: 34.2, children: 2, smoker: true, region: "southeast" },
  },
];

const REGIONS: { value: Region; label: string }[] = [
  { value: "northwest", label: "North India" },
  { value: "northeast", label: "East India" },
  { value: "southeast", label: "South India" },
  { value: "southwest", label: "West India" },
];

const RISK_BADGE_STYLES: Record<RiskTier, string> = {
  Low: "border-[#146B4F]/30 bg-[#146B4F]/10 text-[#146B4F]",
  Moderate: "border-[#B7791F]/35 bg-[#B7791F]/10 text-[#8E5B13]",
  High: "border-[#B84A39]/35 bg-[#B84A39]/10 text-[#9E3829]",
};

const RISK_BAR_COLOR: Record<RiskTier, string> = {
  Low: "bg-[#146B4F]",
  Moderate: "bg-[#B7791F]",
  High: "bg-[#B84A39]",
};

function getBmiCategoryLabel(bmi: number): string {
  if (bmi <= 18.5) return "Underweight";
  if (bmi <= 24.9) return "Normal";
  if (bmi <= 29.9) return "Overweight";
  return "Obese";
}

export default function App() {
  const [form, setForm] = useState<PredictionInput>(DEFAULT_INPUT);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runPrediction = useCallback(async (payload: PredictionInput) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        throw new Error(detail?.detail?.[0]?.msg || detail?.detail || "Prediction request failed");
      }
      const data: PredictionResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reach prediction service");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runPrediction(DEFAULT_INPUT);
  }, [runPrediction]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runPrediction(form);
  };

  const handlePreset = (presetInput: PredictionInput) => {
    setForm(presetInput);
    runPrediction(presetInput);
  };

  const handleReset = () => {
    setForm(DEFAULT_INPUT);
    runPrediction(DEFAULT_INPUT);
  };

  const riskTier: RiskTier = result?.risk_tier ?? "Low";
  const scaleMax = 55000;
  const chargePct = result ? Math.min(100, (result.annual_charge / scaleMax) * 100) : 0;
  const avgPct = result ? Math.min(100, (result.dataset_average / scaleMax) * 100) : 24.1;

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Editorial Top Bar */}
      <header className="border-b border-hairline bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-baseline gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-emeraldAccent">
              Actuarial Estimator
            </span>
            <span className="hidden text-xs text-stone sm:inline">/</span>
            <h1 className="hidden text-sm font-medium text-ink sm:inline">
              Medical Insurance Cost Predictor
            </h1>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs text-stone">
            <span className="border border-hairline bg-white px-2.5 py-1">
              GBR · R² 0.8682
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
        {/* Title & Presets */}
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-hairline pb-6 md:flex-row md:items-end">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Annual Policy Cost Projection
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-stone">
              Enter policyholder attributes below. Numeric inputs are standardized via{" "}
              <code className="font-mono text-xs text-ink">StandardScaler</code> and scored by a
              gradient-boosted regression model.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handlePreset(preset.input)}
                className="border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-emeraldAccent hover:text-emeraldAccent"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main 2-Column Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Input Form */}
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="border border-hairline bg-white p-6 sm:p-7 lg:col-span-5"
          >
            <div className="mb-6 flex items-center justify-between border-b border-hairline pb-3">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-stone">
                Policyholder Profile
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone transition-colors hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            <div className="space-y-6">
              {/* Age */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="age" className="text-sm font-medium text-ink">
                    Age
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="age"
                      type="number"
                      min={18}
                      max={100}
                      value={form.age}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          age: Math.min(100, Math.max(18, Number(e.target.value) || 18)),
                        }))
                      }
                      className="w-16 border border-hairline bg-paper px-2 py-1 text-right font-mono text-sm text-ink focus:border-emeraldAccent focus:outline-none"
                    />
                    <span className="text-xs text-stone">yrs</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={18}
                  max={100}
                  value={form.age}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, age: Number(e.target.value) }))
                  }
                  className="w-full"
                />
              </div>

              {/* BMI */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <label htmlFor="bmi" className="text-sm font-medium text-ink">
                      Body Mass Index (BMI)
                    </label>
                    <span className="border border-hairline bg-paper px-1.5 py-0.5 font-mono text-[11px] text-stone">
                      {getBmiCategoryLabel(form.bmi)}
                    </span>
                  </div>
                  <input
                    id="bmi"
                    type="number"
                    step="0.1"
                    min={12}
                    max={60}
                    value={form.bmi}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        bmi: Math.min(60, Math.max(12, Number(e.target.value) || 12)),
                      }))
                    }
                    className="w-20 border border-hairline bg-paper px-2 py-1 text-right font-mono text-sm text-ink focus:border-emeraldAccent focus:outline-none"
                  />
                </div>
                <input
                  type="range"
                  min={15}
                  max={55}
                  step={0.1}
                  value={form.bmi}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, bmi: Number(e.target.value) }))
                  }
                  className="w-full"
                />
              </div>

              {/* Dependents (Children) */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-ink">Dependents</span>
                  <span className="font-mono text-xs text-stone">{form.children} children</span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, children: count }))}
                      className={`border py-2 font-mono text-xs font-medium transition-colors ${
                        form.children === count
                          ? "border-emeraldAccent bg-emeraldAccent text-white"
                          : "border-hairline bg-paper text-ink hover:border-stone"
                      }`}
                    >
                      {count === 5 ? "5+" : count}
                    </button>
                  ))}
                </div>
              </div>

              {/* Biological Sex & Smoker Status */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="mb-2 block text-sm font-medium text-ink">Sex</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["female", "male"] as Sex[]).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, sex: option }))}
                        className={`border py-2 text-xs font-medium capitalize transition-colors ${
                          form.sex === option
                            ? "border-emeraldAccent bg-emeraldAccent text-white"
                            : "border-hairline bg-paper text-ink hover:border-stone"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-sm font-medium text-ink">Tobacco Use</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { label: "Non-Smoker", value: false },
                      { label: "Smoker", value: true },
                    ].map((option) => (
                      <button
                        key={option.label}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, smoker: option.value }))}
                        className={`border py-2 text-xs font-medium transition-colors ${
                          form.smoker === option.value
                            ? "border-emeraldAccent bg-emeraldAccent text-white"
                            : "border-hairline bg-paper text-ink hover:border-stone"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Region */}
              <div>
                <span className="mb-2 block text-sm font-medium text-ink">India Region</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {REGIONS.map((reg) => (
                    <button
                      key={reg.value}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, region: reg.value }))}
                      className={`border py-2 text-xs font-medium transition-colors ${
                        form.region === reg.value
                          ? "border-emeraldAccent bg-emeraldAccent text-white"
                          : "border-hairline bg-paper text-ink hover:border-stone"
                      }`}
                    >
                      {reg.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 bg-ink px-5 py-3 text-sm font-medium text-paper transition-colors hover:bg-emeraldAccent disabled:opacity-60"
              >
                <span>{loading ? "Calculating..." : "Calculate Estimate"}</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border border-[#B84A39]/40 bg-[#B84A39]/10 px-3 py-2 text-xs text-[#9E3829]"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </motion.form>

          {/* Right Column: Live Estimate, 3D Risk Sculpture & Comparison */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="flex flex-col gap-6 lg:col-span-7"
          >
            {/* Primary Prediction + 3D Card */}
            <div className="border border-hairline bg-white p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-stone">
                      Estimated Annual Charge
                    </span>
                    <span
                      className={`border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${RISK_BADGE_STYLES[riskTier]}`}
                    >
                      {riskTier} Risk
                    </span>
                  </div>

                  <div className="mt-3 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
                    <AnimatedCurrency value={result?.annual_charge ?? 0} />
                  </div>

                  <div className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-2 border-t border-hairline pt-4">
                    <div>
                      <span className="block text-[11px] uppercase tracking-wider text-stone">
                        Monthly Breakdown
                      </span>
                      <AnimatedCurrency
                        value={result?.monthly_charge ?? 0}
                        className="text-lg font-medium text-ink"
                      />
                      <span className="ml-1 font-mono text-xs text-stone">/mo</span>
                    </div>

                    <div>
                      <span className="block text-[11px] uppercase tracking-wider text-stone">
                        BMI Classification
                      </span>
                      <span className="font-mono text-sm font-medium text-ink">
                        {result?.bmi_category ?? getBmiCategoryLabel(form.bmi)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Interactive 3D Risk Sculpture */}
                <div className="w-full shrink-0 border-t border-hairline pt-4 sm:w-48 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                  <RiskSculpture riskTier={riskTier} />
                  <p className="mt-1 text-center font-mono text-[10px] uppercase tracking-widest text-stone">
                    Interactive Risk Core
                  </p>
                </div>
              </div>
            </div>

            {/* Dataset Benchmark Comparison */}
            <div className="border border-hairline bg-white p-6 sm:p-7">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-stone">
                    Dataset Benchmark
                  </span>
                  <p className="mt-0.5 text-sm text-ink">
                    Compared to cohort mean of{" "}
                    <span className="font-mono font-medium">
                      ₹{(result?.dataset_average ?? 13270.42).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </p>
                </div>
                {result && (
                  <span
                    className={`font-mono text-sm font-semibold ${
                      result.delta_vs_average_pct <= 0 ? "text-[#146B4F]" : "text-[#B84A39]"
                    }`}
                  >
                    {result.delta_vs_average_pct > 0 ? "+" : ""}
                    {result.delta_vs_average_pct}% vs avg
                  </span>
                )}
              </div>

              {/* Minimal Horizontal Bar */}
              <div className="relative mt-5 h-3 w-full bg-paper border border-hairline">
                <motion.div
                  className={`h-full ${RISK_BAR_COLOR[riskTier]}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${chargePct}%` }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                />
                {/* Dataset Average Vertical Marker */}
                <div
                  className="absolute -top-1.5 bottom-0 w-px bg-ink"
                  style={{ left: `${avgPct}%` }}
                  title="Dataset Average (₹13,270.42)"
                >
                  <span className="absolute -top-4 -translate-x-1/2 font-mono text-[10px] text-stone">
                    AVG
                  </span>
                </div>
              </div>

              <div className="mt-2 flex justify-between font-mono text-[11px] text-stone">
                <span>₹0</span>
                <span>₹27,500</span>
                <span>₹55,000+</span>
              </div>
            </div>

            {/* Model Validation Metrics Strip */}
            <div className="grid grid-cols-3 border border-hairline bg-white divide-x divide-hairline">
              <div className="p-4 sm:p-5">
                <span className="block text-[11px] uppercase tracking-wider text-stone">
                  R² Score
                </span>
                <span className="mt-1 block font-mono text-base font-semibold text-ink">
                  {result?.model_metrics.r2.toFixed(4) ?? "0.8682"}
                </span>
              </div>
              <div className="p-4 sm:p-5">
                <span className="block text-[11px] uppercase tracking-wider text-stone">
                  MAE
                </span>
                <span className="mt-1 block font-mono text-base font-semibold text-ink">
                  ₹{(result?.model_metrics.mae ?? 2586.96).toLocaleString("en-IN")}
                </span>
              </div>
              <div className="p-4 sm:p-5">
                <span className="block text-[11px] uppercase tracking-wider text-stone">
                  RMSE
                </span>
                <span className="mt-1 block font-mono text-base font-semibold text-ink">
                  ₹{(result?.model_metrics.rmse ?? 4735.49).toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
