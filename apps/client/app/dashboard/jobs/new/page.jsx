
"use client";

import { useState, useEffect }        from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link                           from "next/link";
import { useCreateJob }               from "@/hooks/useJobs";
import { cn, isValidEmail }           from "@/lib/utils";

// ─── Job Type Config ──────────────────────────────────────────────
const JOB_TYPES = {
  email: {
    icon:        "📧",
    label:       "Email",
    description: "Send templated emails via SMTP",
    color:       "border-blue-300   bg-blue-50   text-blue-700",
    activeColor: "border-blue-500   bg-blue-100  ring-2 ring-blue-500",
    fields: ["to", "template", "data"],
  },
  image: {
    icon:        "🖼️",
    label:       "Image",
    description: "Resize, convert, compress, crop images",
    color:       "border-purple-300 bg-purple-50 text-purple-700",
    activeColor: "border-purple-500 bg-purple-100 ring-2 ring-purple-500",
    fields: ["inputPath", "operation", "options"],
  },
  report: {
    icon:        "📊",
    label:       "Report",
    description: "Generate CSV or PDF reports",
    color:       "border-green-300  bg-green-50  text-green-700",
    activeColor: "border-green-500  bg-green-100 ring-2 ring-green-500",
    fields: ["report_type", "format", "from", "to"],
  },
};

const EMAIL_TEMPLATES = ["welcome", "job_completed", "job_failed", "custom"];
const IMAGE_OPERATIONS = ["resize", "convert", "compress", "grayscale", "crop", "blur", "rotate", "thumbnail"];
const IMAGE_FORMATS    = ["jpeg", "png", "webp", "avif"];
const REPORT_TYPES     = ["job_summary", "job_stats"];
const REPORT_FORMATS   = ["csv", "pdf"];

// ─── Input Component ─────────────────────────────────────────────
const Field = ({ label, error, required, hint, children }) => (
  <div>
    <div className="flex items-center justify-between mb-1.5">
      <label className="text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {hint && <span className="text-xs text-gray-400">{hint}</span>}
    </div>
    {children}
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
);

const Input = ({ error, className, ...props }) => (
  <input
    {...props}
    className={cn(
      "w-full px-3 py-2.5 rounded-lg border text-sm outline-none transition-all",
      "placeholder:text-gray-400",
      "focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
      error
        ? "border-red-400 bg-red-50"
        : "border-gray-300 bg-white hover:border-gray-400",
      className
    )}
  />
);

const Select = ({ error, className, children, ...props }) => (
  <select
    {...props}
    className={cn(
      "w-full px-3 py-2.5 rounded-lg border text-sm outline-none transition-all",
      "focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
      "bg-white",
      error
        ? "border-red-400 bg-red-50"
        : "border-gray-300 hover:border-gray-400",
      className
    )}
  >
    {children}
  </select>
);

// ─── New Job Page ─────────────────────────────────────────────────
export default function NewJobPage() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const { createJob, isLoading } = useCreateJob();

  // ── Form State ─────────────────────────────────────────────────
  const [type,     setType]     = useState(searchParams.get("type") || "email");
  const [errors,   setErrors]   = useState({});
  const [apiError, setApiError] = useState(null);
  const [success,  setSuccess]  = useState(false);

  const [form, setForm] = useState({
    // Common
    name:         "",
    priority:     0,
    max_attempts: 3,
    scheduled_at: "",

    // Email
    to:           "",
    template:     "welcome",
    customSubject:"",
    customBody:   "",

    // Image
    inputPath:    "",
    operation:    "resize",
    width:        "",
    height:       "",
    quality:      80,
    format:       "webp",
    angle:        90,
    sigma:        3,
    size:         200,

    // Report
    report_type:  "job_summary",
    report_format:"csv",
    from:         "",
    to_date:      "",
  });

  const set = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: null }));
    setApiError(null);
  };

  // ── Validation ──────────────────────────────────────────────────
  const validate = () => {
    const errs = {};

    if (!form.name.trim()) errs.name = "Job name is required";

    if (type === "email") {
      if (!form.to)               errs.to       = "Recipient email is required";
      else if (!isValidEmail(form.to)) errs.to  = "Enter a valid email address";
      if (!form.template)         errs.template = "Template is required";
      if (form.template === "custom") {
        if (!form.customSubject)  errs.customSubject = "Subject is required";
        if (!form.customBody)     errs.customBody    = "Body is required";
      }
    }

    if (type === "image") {
      if (!form.inputPath) errs.inputPath = "Input file path is required";
      if (form.operation === "resize" && !form.width && !form.height)
        errs.width = "Width or height is required for resize";
      if (form.operation === "crop") {
        if (!form.width)  errs.width  = "Width is required for crop";
        if (!form.height) errs.height = "Height is required for crop";
      }
    }

    if (type === "report") {
      if (!form.report_type) errs.report_type = "Report type is required";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Build Payload ───────────────────────────────────────────────
  const buildPayload = () => {
    if (type === "email") {
      return {
        to:       form.to,
        template: form.template,
        data:     form.template === "custom"
          ? { subject: form.customSubject, body: form.customBody }
          : {},
      };
    }

    if (type === "image") {
      const options = {};
      if (form.operation === "resize")    { options.width = Number(form.width); options.height = Number(form.height); }
      if (form.operation === "convert")   { options.format  = form.format; }
      if (form.operation === "compress")  { options.quality = Number(form.quality); }
      if (form.operation === "blur")      { options.sigma   = Number(form.sigma); }
      if (form.operation === "rotate")    { options.angle   = Number(form.angle); }
      if (form.operation === "thumbnail") { options.size    = Number(form.size); }
      if (form.operation === "crop") {
        options.left   = Number(form.left   || 0);
        options.top    = Number(form.top    || 0);
        options.width  = Number(form.width);
        options.height = Number(form.height);
      }
      return { inputPath: form.inputPath, operation: form.operation, options };
    }

    if (type === "report") {
      return {
        report_type: form.report_type,
        format:      form.report_format,
        from:        form.from   || undefined,
        to:          form.to_date || undefined,
      };
    }
  };

  // ── Submit ──────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const result = await createJob({
      name:         form.name.trim(),
      type,
      payload:      buildPayload(),
      priority:     Number(form.priority),
      max_attempts: Number(form.max_attempts),
      scheduled_at: form.scheduled_at || null,
    });

    if (result.success) {
      setSuccess(true);
      setTimeout(() => router.push(`/dashboard/jobs/${result.job.id}`), 1000);
    } else {
      setApiError(result.error || "Failed to create job");
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">

      {/* ── Header ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/jobs"
          className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/>
          </svg>
        </Link>
        <div>
          <h2 className="text-xl font-bold text-gray-900">New Job</h2>
          <p className="text-sm text-gray-500">Schedule a background job</p>
        </div>
      </div>

      {/* ── Success Banner ───────────────────────────────────────── */}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3 animate-fade-in">
          <span className="text-2xl">✅</span>
          <div>
            <p className="text-sm font-semibold text-green-800">Job created successfully!</p>
            <p className="text-xs text-green-600">Redirecting to job detail...</p>
          </div>
        </div>
      )}

      {/* ── API Error ────────────────────────────────────────────── */}
      {apiError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 animate-fade-in">
          <span className="text-red-500">⚠️</span>
          <p className="text-sm text-red-700">{apiError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* ── Job Type Selector ─────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Job Type</h3>
          <div className="grid grid-cols-3 gap-3">
            {Object.entries(JOB_TYPES).map(([key, config]) => (
              <button
                key={key}
                type="button"
                onClick={() => { setType(key); setErrors({}); }}
                className={cn(
                  "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all",
                  "text-center cursor-pointer",
                  type === key ? config.activeColor : `${config.color} hover:opacity-80`
                )}
              >
                <span className="text-2xl">{config.icon}</span>
                <span className="text-xs font-semibold">{config.label}</span>
                <span className="text-xs opacity-70 hidden sm:block">{config.description}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Common Fields ──────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Job Settings</h3>

          {/* Name */}
          <Field label="Job Name" required error={errors.name}>
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder={`e.g. ${type === "email" ? "Welcome Email" : type === "image" ? "Resize Avatar" : "Monthly Report"}`}
              error={errors.name}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            {/* Priority */}
            <Field label="Priority" hint="0–10">
              <Select value={form.priority} onChange={(e) => set("priority", e.target.value)}>
                <option value={0}>0 — Normal</option>
                <option value={5}>5 — High</option>
                <option value={10}>10 — Critical</option>
              </Select>
            </Field>

            {/* Max Attempts */}
            <Field label="Max Attempts" hint="1–10">
              <Input
                type="number"
                min={1} max={10}
                value={form.max_attempts}
                onChange={(e) => set("max_attempts", e.target.value)}
              />
            </Field>
          </div>

          {/* Scheduled At */}
          <Field label="Schedule For" hint="Leave empty to run immediately">
            <Input
              type="datetime-local"
              value={form.scheduled_at}
              onChange={(e) => set("scheduled_at", e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
            />
          </Field>
        </div>

        {/* ── Email Fields ────────────────────────────────────────── */}
        {type === "email" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4 animate-fade-in">
            <h3 className="text-sm font-semibold text-gray-900">📧 Email Settings</h3>

            <Field label="Recipient Email" required error={errors.to}>
              <Input
                type="email"
                value={form.to}
                onChange={(e) => set("to", e.target.value)}
                placeholder="recipient@example.com"
                error={errors.to}
              />
            </Field>

            <Field label="Template" required error={errors.template}>
              <Select
                value={form.template}
                onChange={(e) => set("template", e.target.value)}
                error={errors.template}
              >
                {EMAIL_TEMPLATES.map((t) => (
                  <option key={t} value={t}>{t.replace("_", " ")}</option>
                ))}
              </Select>
            </Field>

            {form.template === "custom" && (
              <div className="space-y-4 animate-fade-in">
                <Field label="Subject" required error={errors.customSubject}>
                  <Input
                    value={form.customSubject}
                    onChange={(e) => set("customSubject", e.target.value)}
                    placeholder="Email subject line"
                    error={errors.customSubject}
                  />
                </Field>
                <Field label="Body" required error={errors.customBody}>
                  <textarea
                    value={form.customBody}
                    onChange={(e) => set("customBody", e.target.value)}
                    placeholder="Email body (HTML supported)"
                    rows={4}
                    className={cn(
                      "w-full px-3 py-2.5 rounded-lg border text-sm outline-none transition-all resize-none",
                      "placeholder:text-gray-400",
                      "focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
                      errors.customBody
                        ? "border-red-400 bg-red-50"
                        : "border-gray-300 hover:border-gray-400"
                    )}
                  />
                  {errors.customBody && <p className="mt-1 text-xs text-red-600">{errors.customBody}</p>}
                </Field>
              </div>
            )}
          </div>
        )}

        {/* ── Image Fields ─────────────────────────────────────────── */}
        {type === "image" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4 animate-fade-in">
            <h3 className="text-sm font-semibold text-gray-900">🖼️ Image Settings</h3>

            <Field label="Input File Path" required error={errors.inputPath}>
              <Input
                value={form.inputPath}
                onChange={(e) => set("inputPath", e.target.value)}
                placeholder="/uploads/photo.jpg"
                error={errors.inputPath}
              />
            </Field>

            <Field label="Operation" required>
              <Select value={form.operation} onChange={(e) => set("operation", e.target.value)}>
                {IMAGE_OPERATIONS.map((op) => (
                  <option key={op} value={op}>{op.charAt(0).toUpperCase() + op.slice(1)}</option>
                ))}
              </Select>
            </Field>

            {/* Dynamic options per operation */}
            {["resize", "crop"].includes(form.operation) && (
              <div className="grid grid-cols-2 gap-4 animate-fade-in">
                <Field label="Width (px)" error={errors.width}>
                  <Input type="number" min={1} value={form.width} onChange={(e) => set("width", e.target.value)} placeholder="800" error={errors.width}/>
                </Field>
                <Field label="Height (px)" error={errors.height}>
                  <Input type="number" min={1} value={form.height} onChange={(e) => set("height", e.target.value)} placeholder="600" error={errors.height}/>
                </Field>
              </div>
            )}

            {form.operation === "convert" && (
              <Field label="Output Format" className="animate-fade-in">
                <Select value={form.format} onChange={(e) => set("format", e.target.value)}>
                  {IMAGE_FORMATS.map((f) => (
                    <option key={f} value={f}>{f.toUpperCase()}</option>
                  ))}
                </Select>
              </Field>
            )}

            {form.operation === "compress" && (
              <Field label="Quality" hint={`${form.quality}%`} className="animate-fade-in">
                <input
                  type="range" min={1} max={100}
                  value={form.quality}
                  onChange={(e) => set("quality", e.target.value)}
                  className="w-full accent-blue-600"
                />
              </Field>
            )}

            {form.operation === "rotate" && (
              <Field label="Angle (degrees)" className="animate-fade-in">
                <Input type="number" value={form.angle} onChange={(e) => set("angle", e.target.value)} placeholder="90"/>
              </Field>
            )}

            {form.operation === "blur" && (
              <Field label="Sigma" hint="Blur intensity" className="animate-fade-in">
                <Input type="number" min={0.3} max={100} step={0.1} value={form.sigma} onChange={(e) => set("sigma", e.target.value)}/>
              </Field>
            )}

            {form.operation === "thumbnail" && (
              <Field label="Size (px)" hint="Width & height" className="animate-fade-in">
                <Input type="number" min={1} value={form.size} onChange={(e) => set("size", e.target.value)} placeholder="200"/>
              </Field>
            )}
          </div>
        )}

        {/* ── Report Fields ─────────────────────────────────────────── */}
        {type === "report" && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4 animate-fade-in">
            <h3 className="text-sm font-semibold text-gray-900">📊 Report Settings</h3>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Report Type" required error={errors.report_type}>
                <Select
                  value={form.report_type}
                  onChange={(e) => set("report_type", e.target.value)}
                  error={errors.report_type}
                >
                  {REPORT_TYPES.map((t) => (
                    <option key={t} value={t}>{t.replace("_", " ")}</option>
                  ))}
                </Select>
              </Field>

              <Field label="Format">
                <Select value={form.report_format} onChange={(e) => set("report_format", e.target.value)}>
                  {REPORT_FORMATS.map((f) => (
                    <option key={f} value={f}>{f.toUpperCase()}</option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field label="From Date" hint="Optional">
                <Input type="date" value={form.from} onChange={(e) => set("from", e.target.value)}/>
              </Field>
              <Field label="To Date" hint="Optional">
                <Input type="date" value={form.to_date} onChange={(e) => set("to_date", e.target.value)}/>
              </Field>
            </div>
          </div>
        )}

        {/* ── Submit ────────────────────────────────────────────────── */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isLoading || success}
            className={cn(
              "flex-1 flex items-center justify-center gap-2",
              "py-2.5 px-6 rounded-lg text-sm font-semibold transition-all",
              "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2",
              success
                ? "bg-green-600 text-white cursor-default"
                : isLoading
                ? "bg-blue-400 text-white cursor-not-allowed"
                : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm active:scale-[0.98]"
            )}
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Creating Job...
              </>
            ) : success ? (
              <>✅ Job Created!</>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
                </svg>
                Create Job
              </>
            )}
          </button>

          <Link
            href="/dashboard/jobs"
            className="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-600 border border-gray-300 hover:bg-gray-50 transition-all"
          >
            Cancel
          </Link>
        </div>

      </form>
    </div>
  );
}