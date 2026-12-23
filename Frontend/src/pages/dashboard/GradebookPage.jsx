import { useState, useEffect, useMemo, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Plus,
  Download,
  Search,
  Info,
  Trash2,
  Pencil,
  X,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from "lucide-react";
import { useClassData } from "../../context/ClassDataContext";

const EMPTY_FORM = {
  code: "",
  name: "",
  oe: 12,
  ie: 12,
  pRaw: 5,
  bRaw: 0,
  aRaw: 0,
  nRaw: 0,
};

export default function GradebookPage() {
  const outlet = useOutletContext() || {};
  const selectedClass = outlet.selectedClass || "2BAC PC1";
  const setHeaderActions = outlet.setHeaderActions;

  const { getClassData, updateStudent, addStudent, deleteStudent } =
    useClassData();

  const classData = useMemo(
    () => getClassData(selectedClass),
    [getClassData, selectedClass],
  );

  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState("all");
  const [formulaOpen, setFormulaOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCode, setEditingCode] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [confirmDeleteCode, setConfirmDeleteCode] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }, []);

  const openAddModal = useCallback(() => {
    setEditingCode(null);
    setForm({
      ...EMPTY_FORM,
      code: `M13409${Math.floor(1000 + Math.random() * 8999)}`,
    });
    setModalOpen(true);
  }, []);

  const openEditModal = (student) => {
    setEditingCode(student.code);
    setForm({
      code: student.code,
      name: student.name,
      oe: student.oe,
      ie: student.ie,
      pRaw: student.pRaw,
      bRaw: student.bRaw,
      aRaw: student.aRaw,
      nRaw: student.nRaw,
    });
    setModalOpen(true);
  };

  const handleExportCsv = useCallback(() => {
    const header = [
      "Massar_Code",
      "Full_Name",
      "Oral_Exam",
      "InClass_Exam",
      "Exam_Total",
      "P_Raw",
      "B_Raw",
      "A_Raw",
      "N_Raw",
      "IA_Total",
      "Final_GPA",
      "Rank",
    ];
    const rows = classData.students.map((s) =>
      [
        s.code,
        `"${s.name}"`,
        s.oe,
        s.ie,
        s.examTotal.toFixed(2),
        s.pRaw,
        s.bRaw,
        s.aRaw,
        s.nRaw,
        s.iaTotal.toFixed(2),
        s.gpa.toFixed(2),
        s.rank,
      ].join(","),
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MassarAI_${selectedClass.replace(/\s+/g, "_")}_Gradebook.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${selectedClass} gradebook CSV.`);
  }, [classData.students, selectedClass, notify]);

  // Inject header actions
  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleExportCsv}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-2xl border border-light-outline-variant bg-light-surface px-3.5 py-2 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low transition-colors"
        >
          <Download className="h-4 w-4 text-light-primary" />
          Export CSV
        </button>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-light-primary px-3.5 py-2 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container transition-colors shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Add Student
        </button>
      </div>,
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, handleExportCsv, openAddModal]);

  const handleInlineEdit = (code, field, rawVal) => {
    const num = Number(rawVal);
    if (Number.isNaN(num)) return;
    const bounded =
      field === "oe" || field === "ie"
        ? Math.max(0, Math.min(20, num))
        : Math.max(0, num);
    updateStudent(selectedClass, code, { [field]: bounded });
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) return;
    if (editingCode) {
      updateStudent(selectedClass, editingCode, {
        name: form.name.trim(),
        oe: Number(form.oe) || 0,
        ie: Number(form.ie) || 0,
        pRaw: Number(form.pRaw) || 0,
        bRaw: Number(form.bRaw) || 0,
        aRaw: Number(form.aRaw) || 0,
        nRaw: Number(form.nRaw) || 0,
      });
      notify(`Updated ${form.name.trim()}.`);
    } else {
      addStudent(selectedClass, form);
      notify(`Added ${form.name.trim()} to ${selectedClass}.`);
    }
    setModalOpen(false);
  };

  const handleDeleteClick = (code) => {
    if (confirmDeleteCode === code) {
      deleteStudent(selectedClass, code);
      setConfirmDeleteCode(null);
      notify("Student removed.");
    } else {
      setConfirmDeleteCode(code);
      setTimeout(
        () => setConfirmDeleteCode((prev) => (prev === code ? null : prev)),
        3000,
      );
    }
  };

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classData.students.filter((s) => {
      if (filterMode === "at-risk" && s.gpa >= 10) return false;
      if (filterMode === "honor" && s.gpa < 14) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
      );
    });
  }, [classData.students, search, filterMode]);

  // Projected GPA preview inside modal
  const projectedGpa = useMemo(() => {
    const oe = Math.max(0, Math.min(20, Number(form.oe) || 0));
    const ie = Math.max(0, Math.min(20, Number(form.ie) || 0));
    const exam = (oe + ie) / 2;
    const maxP = Math.max(classData.maxima.maxP, Number(form.pRaw) || 0);
    const maxB = Math.max(classData.maxima.maxB, Number(form.bRaw) || 0);
    const maxA = Math.max(classData.maxima.maxA, Number(form.aRaw) || 0);
    const maxN = Math.max(classData.maxima.maxN, Number(form.nRaw) || 0);
    const P = maxP > 0 ? (5 * (Number(form.pRaw) || 0)) / maxP : 0;
    const B = maxB > 0 ? 5 - (5 * (Number(form.bRaw) || 0)) / maxB : 5;
    const A = maxA > 0 ? 5 - (5 * (Number(form.aRaw) || 0)) / maxA : 5;
    const N = maxN > 0 ? 5 - (5 * (Number(form.nRaw) || 0)) / maxN : 5;
    return Math.max(0, Math.min(20, (exam + P + B + A + N) / 2));
  }, [form, classData.maxima]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-light-background px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-7xl space-y-5">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-dark-surface-container-lowest border border-dark-primary/40 px-4 py-3 text-xs font-semibold text-dark-on-surface shadow-lg">
            <CheckCircle2 className="h-4 w-4 text-dark-primary" />
            {toast}
          </div>
        )}

        {/* Live Class Maxima Dark KPI Strip */}
        <section className="rounded-2xl bg-dark-surface-container-lowest border border-dark-outline-variant/60 p-5 text-dark-on-surface flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-dark-primary">
              Live Normalization Reference • {selectedClass}
            </span>
            <h2 className="font-headline text-lg font-bold mt-0.5">
              Class Avg:{" "}
              <span className="font-mono tabular-nums text-dark-primary">
                {classData.stats.avgGpa.toFixed(2)}/20
              </span>
              <span className="ml-3 text-xs font-normal text-dark-on-surface-variant">
                ({classData.stats.count} students • {classData.stats.passRate}%
                passing)
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:gap-3 text-center">
            {[
              { label: "Max P", val: classData.maxima.maxP },
              { label: "Max B", val: classData.maxima.maxB },
              { label: "Max A", val: classData.maxima.maxA },
              { label: "Max N", val: classData.maxima.maxN },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl bg-dark-surface-container-low px-3 py-2"
              >
                <div className="font-mono tabular-nums text-sm font-bold text-dark-primary">
                  {m.val}
                </div>
                <div className="text-[10px] text-dark-on-surface-variant">
                  {m.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Collapsible Formula Drawer */}
        <div className="rounded-2xl border border-light-outline-variant/80 bg-light-surface overflow-hidden">
          <button
            type="button"
            onClick={() => setFormulaOpen((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Info className="h-4 w-4 text-light-primary" />
              How MassarAI /20 Normalized GPA Recalculates Live
            </span>
            {formulaOpen ? (
              <ChevronUp className="h-4 w-4 text-light-on-surface-variant" />
            ) : (
              <ChevronDown className="h-4 w-4 text-light-on-surface-variant" />
            )}
          </button>
          {formulaOpen && (
            <div className="border-t border-light-outline-variant/60 px-4 py-3 bg-light-surface-container-low/60 font-mono text-xs text-light-on-surface-variant grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>E_T = (OE + IE) / 2</div>
              <div>P = 5×p/maxP • B,A,N = 5 − 5×x/maxX</div>
              <div className="font-bold text-light-primary">
                GPA = (IA_T + E_T) / 2 ∈ [0, 20]
              </div>
            </div>
          )}
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-light-on-surface-variant" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter student or Massar code..."
              className="w-full rounded-2xl border border-light-outline-variant bg-light-surface pl-10 pr-4 py-2 text-xs text-light-on-surface focus:border-light-primary outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {[
              { id: "all", label: `All (${classData.stats.count})` },
              {
                id: "at-risk",
                label: `At-Risk (${classData.stats.atRiskCount})`,
              },
              {
                id: "honor",
                label: `Distinction (${classData.stats.honorCount})`,
              },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilterMode(btn.id)}
                className={`rounded-2xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filterMode === btn.id
                    ? "bg-light-primary text-light-on-primary"
                    : "border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Editable Gradebook Grid */}
        <section className="rounded-2xl border border-light-outline-variant/80 bg-light-surface shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-light-surface-container-low text-light-on-surface-variant uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-3 py-3 font-semibold">Student</th>
                  <th className="px-2 py-3 text-center font-semibold">
                    OE /20
                  </th>
                  <th className="px-2 py-3 text-center font-semibold">
                    IE /20
                  </th>
                  <th className="px-2 py-3 text-center font-semibold">
                    P (raw)
                  </th>
                  <th className="px-2 py-3 text-center font-semibold">
                    B (raw)
                  </th>
                  <th className="px-2 py-3 text-center font-semibold">
                    A (raw)
                  </th>
                  <th className="px-2 py-3 text-center font-semibold">
                    N (raw)
                  </th>
                  <th className="px-3 py-3 text-right font-semibold">IA /20</th>
                  <th className="px-3 py-3 text-right font-semibold">
                    GPA /20
                  </th>
                  <th className="px-3 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/60">
                {filteredStudents.map((s) => (
                  <tr
                    key={s.code}
                    className="hover:bg-light-surface-container-low/40"
                  >
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-light-on-surface">
                        {s.name}
                      </div>
                      <div className="font-mono text-[10px] text-light-on-surface-variant">
                        {s.code} • #{s.rank}
                      </div>
                    </td>

                    {["oe", "ie", "pRaw", "bRaw", "aRaw", "nRaw"].map(
                      (field) => (
                        <td key={field} className="px-1.5 py-2 text-center">
                          <input
                            type="number"
                            step={
                              field === "oe" || field === "ie" ? "0.25" : "1"
                            }
                            min="0"
                            max={
                              field === "oe" || field === "ie"
                                ? "20"
                                : undefined
                            }
                            value={s[field]}
                            onChange={(e) =>
                              handleInlineEdit(s.code, field, e.target.value)
                            }
                            className="w-16 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-2 py-1.5 text-center font-mono tabular-nums text-xs font-semibold text-light-on-surface focus:border-light-primary focus:bg-light-surface outline-none"
                          />
                        </td>
                      ),
                    )}

                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-light-on-surface-variant">
                      {s.iaTotal.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span
                        className={`inline-block rounded-xl px-2.5 py-1 font-mono tabular-nums font-bold ${
                          s.gpa < 10
                            ? "bg-light-error-container text-light-on-error-container"
                            : s.gpa >= 14
                              ? "bg-light-secondary-container text-light-on-secondary-container"
                              : "bg-light-surface-container-low text-light-on-surface"
                        }`}
                      >
                        {s.gpa.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(s)}
                          className="rounded-xl p-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary"
                          aria-label={`Edit ${s.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(s.code)}
                          className={`rounded-xl px-2 py-1 text-[11px] font-semibold transition-colors ${
                            confirmDeleteCode === s.code
                              ? "bg-light-error text-light-on-error"
                              : "text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container"
                          }`}
                          aria-label={`Delete ${s.name}`}
                        >
                          {confirmDeleteCode === s.code ? (
                            "Confirm?"
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Add / Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <form
            onSubmit={handleModalSubmit}
            className="relative z-10 w-full max-w-lg rounded-2xl border border-light-outline-variant bg-light-surface p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-lg font-bold text-light-on-surface">
                {editingCode
                  ? "Edit Student Record"
                  : `Add Student to ${selectedClass}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-light-on-surface-variant">
                  Massar Code
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingCode)}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 font-mono text-xs text-light-on-surface disabled:opacity-60 outline-none focus:border-light-primary"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-light-on-surface-variant">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Karim El Mansouri"
                  className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 text-xs text-light-on-surface outline-none focus:border-light-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { key: "oe", label: "Oral Exam (/20)", max: 20, step: "0.25" },
                { key: "ie", label: "In-Class (/20)", max: 20, step: "0.25" },
                { key: "pRaw", label: "Participation", step: "1" },
                { key: "bRaw", label: "Behavior (pen.)", step: "1" },
                { key: "aRaw", label: "Absences", step: "1" },
                { key: "nRaw", label: "Notebook (pen.)", step: "1" },
              ].map((f) => (
                <div key={f.key} className="space-y-1">
                  <label className="text-[11px] font-semibold text-light-on-surface-variant">
                    {f.label}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={f.max}
                    step={f.step}
                    value={form[f.key]}
                    onChange={(e) =>
                      setForm({ ...form, [f.key]: Number(e.target.value) })
                    }
                    className="w-full rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono tabular-nums text-xs text-light-on-surface outline-none focus:border-light-primary"
                  />
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-dark-surface-container-lowest p-3.5 flex items-center justify-between text-dark-on-surface">
              <span className="text-xs text-dark-on-surface-variant">
                Projected Normalized GPA
              </span>
              <span className="font-mono tabular-nums text-base font-bold text-dark-primary">
                {projectedGpa.toFixed(2)} / 20
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-2xl border border-light-outline-variant px-4 py-2 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-2xl bg-light-primary px-5 py-2 text-xs font-semibold text-light-on-primary hover:bg-light-primary-container shadow-sm"
              >
                {editingCode ? "Save Changes" : "Add Student"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
