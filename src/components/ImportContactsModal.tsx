import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Info,
  Upload,
  X,
} from 'lucide-react';
import { crmApi } from '../lib/api.ts';
import {
  downloadSampleContactsCsv,
  MAX_CSV_FILE_BYTES,
  MAX_CSV_IMPORT_ROWS,
  parseContactsCsv,
  type CsvParseResult,
} from '../lib/csvImport.ts';
import type { BulkContactImportResult, Contact } from '../types/crm.ts';
import { useLanguage } from '../context/LanguageContext.tsx';

interface ImportContactsModalProps {
  existingContacts: Contact[];
  onClose: () => void;
  onImported: (result: BulkContactImportResult) => void;
}

export function ImportContactsModal({
  existingContacts,
  onClose,
  onImported,
}: ImportContactsModalProps) {
  const { t, language } = useLanguage();
  const mt = t.contacts.importModal;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<CsvParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [skipDuplicatesByEmail, setSkipDuplicatesByEmail] = useState(true);
  const [createMissingCompanies, setCreateMissingCompanies] = useState(true);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !importing) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, importing]);

  const existingEmailSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of existingContacts) {
      if (c.email) set.add(c.email.trim().toLowerCase());
    }
    return set;
  }, [existingContacts]);

  const duplicateAnalysis = useMemo(() => {
    if (!parseResult) {
      return { duplicateCount: 0, netToImport: 0 };
    }
    const seen = new Set(existingEmailSet);
    let duplicateCount = 0;
    for (const row of parseResult.validRows) {
      const emailKey = row.email?.trim().toLowerCase();
      if (emailKey) {
        if (seen.has(emailKey)) {
          duplicateCount += 1;
        } else {
          seen.add(emailKey);
        }
      }
    }
    const netToImport = skipDuplicatesByEmail
      ? Math.max(0, parseResult.validRows.length - duplicateCount)
      : parseResult.validRows.length;
    return { duplicateCount, netToImport };
  }, [parseResult, existingEmailSet, skipDuplicatesByEmail]);

  const processFile = async (file: File) => {
    setError(null);
    setParseResult(null);

    if (file.size > MAX_CSV_FILE_BYTES) {
      setError(mt.fileTooLarge);
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseContactsCsv(text);

      if (parsed.totalDataRows === 0) {
        setError(mt.fileEmpty);
        return;
      }

      const hasNameColumn =
        parsed.mappedFields.includes('firstName') ||
        parsed.mappedFields.includes('fullName');
      if (!hasNameColumn) {
        setError(mt.missingRequiredHeaders);
        return;
      }

      setFileName(file.name);
      setParseResult(parsed);
    } catch {
      setError(mt.importGenericError);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleImport = async () => {
    if (!parseResult || parseResult.validRows.length === 0) return;
    setImporting(true);
    setError(null);
    try {
      const payloadRows = parseResult.validRows.map((row) => ({
        firstName: row.firstName,
        lastName: row.lastName,
        email: row.email,
        phone: row.phone,
        jobTitle: row.jobTitle,
        companyName: row.companyName,
        status: row.status,
        source: row.source,
        notes: row.notes,
      }));
      const result = await crmApi.importContactsBulk({
        contacts: payloadRows,
        skipDuplicatesByEmail,
        createMissingCompanies,
      });
      onImported(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : mt.importGenericError);
    } finally {
      setImporting(false);
    }
  };

  const reasonLabel = (
    code: 'missing_name' | 'missing_last_name' | 'invalid_email'
  ) => {
    if (code === 'missing_name') return mt.errorMissingName;
    if (code === 'missing_last_name') return mt.errorMissingLastName;
    return mt.errorInvalidEmail;
  };

  const previewRows = parseResult ? parseResult.validRows.slice(0, 8) : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !importing) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-csv-modal-title"
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id="import-csv-modal-title"
              className="text-base font-semibold text-slate-900 flex items-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4 text-blue-700 shrink-0" />
              <span>{mt.title}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{mt.subtitle}</p>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            aria-label={t.common.closeWindow}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Format Instructions Box */}
          <section className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                <span>{mt.guideTitle}</span>
              </h3>
              <button
                type="button"
                onClick={() => downloadSampleContactsCsv(language)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-md cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{mt.downloadTemplate}</span>
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{mt.guideIntro}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-white border border-slate-200/90 rounded-md p-3 space-y-1">
                <p className="font-semibold text-slate-900">{mt.requiredColsTitle}</p>
                <p className="text-slate-600 leading-relaxed">{mt.requiredColsText}</p>
              </div>
              <div className="bg-white border border-slate-200/90 rounded-md p-3 space-y-1">
                <p className="font-semibold text-slate-900">{mt.optionalColsTitle}</p>
                <p className="text-slate-600 leading-relaxed">{mt.optionalColsText}</p>
              </div>
            </div>

            <div className="space-y-1 text-[11px] text-slate-600">
              <p className="font-semibold text-slate-800">{mt.rulesTitle}</p>
              <ul className="list-disc pl-4 space-y-0.5 leading-relaxed">
                <li>{mt.ruleDelimiter}</li>
                <li>{mt.ruleStatusValues}</li>
                <li>{mt.ruleSourceValues}</li>
                <li>{mt.ruleCompanyLink}</li>
              </ul>
            </div>

            {/* Concrete CSV Example Snippet */}
            <div className="bg-slate-900 text-slate-100 rounded-md p-3 overflow-x-auto">
              <pre className="text-[11px] font-mono leading-relaxed whitespace-pre">
                <span className="text-sky-300">{mt.exampleHeader}</span>
                {'\n'}
                <span className="text-slate-200">{mt.exampleRow}</span>
              </pre>
            </div>
          </section>

          {/* Upload / Dropzone */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv,text/plain"
              onChange={handleFileChange}
              className="hidden"
            />
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                dragging
                  ? 'border-blue-700 bg-blue-50/60'
                  : 'border-slate-300 bg-white hover:border-slate-400'
              }`}
            >
              <Upload className="w-6 h-6 text-slate-400 mx-auto mb-2" />
              {fileName && parseResult ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-900">{fileName}</p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                  >
                    <span>{mt.changeFile}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-800">
                    {mt.dropzoneTitle}
                  </p>
                  <p className="text-xs text-slate-500">{mt.dropzoneSubtitle}</p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{mt.chooseFile}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Parsed Validation Summary & Preview */}
          {parseResult && (
            <div className="space-y-4">
              {parseResult.truncatedByLimit && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-800">
                  {mt.limitTruncated(MAX_CSV_IMPORT_ROWS)}
                </div>
              )}

              {/* Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white">
                <div className="p-3">
                  <p className="text-[11px] text-slate-500">{mt.summaryTotal}</p>
                  <p className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                    {parseResult.totalDataRows}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-slate-500">{mt.summaryValid}</p>
                  <p className="text-lg font-semibold font-mono tabular-nums text-emerald-700">
                    {duplicateAnalysis.netToImport}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-slate-500">{mt.summaryDuplicates}</p>
                  <p className="text-lg font-semibold font-mono tabular-nums text-blue-700">
                    {duplicateAnalysis.duplicateCount}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] text-slate-500">{mt.summaryInvalid}</p>
                  <p className="text-lg font-semibold font-mono tabular-nums text-amber-700">
                    {parseResult.invalidRows.length}
                  </p>
                </div>
              </div>

              {/* Detected Columns */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-medium text-slate-600">
                  {mt.detectedColumnsLabel}
                </span>
                {parseResult.headers.map((hdr, idx) => (
                  <span
                    key={`${hdr}-${idx}`}
                    className="px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-700 font-mono rounded"
                  >
                    {hdr}
                  </span>
                ))}
              </div>

              {/* Options */}
              <div className="space-y-2 pt-1">
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipDuplicatesByEmail}
                    onChange={(e) => setSkipDuplicatesByEmail(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                  />
                  <span>{mt.optSkipDuplicates}</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createMissingCompanies}
                    onChange={(e) => setCreateMissingCompanies(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                  />
                  <span>{mt.optCreateCompanies}</span>
                </label>
              </div>

              {/* Valid Preview Table */}
              {previewRows.length > 0 && (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        {mt.previewTitle(
                          previewRows.length,
                          parseResult.validRows.length
                        )}
                      </span>
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-white text-slate-500">
                          <th className="py-2 px-3 font-medium">
                            {t.contacts.colContact}
                          </th>
                          <th className="py-2 px-3 font-medium">
                            {t.contacts.colCompany}
                          </th>
                          <th className="py-2 px-3 font-medium">
                            {t.contacts.colEmailPhone}
                          </th>
                          <th className="py-2 px-3 font-medium">
                            {t.contacts.colStatus}
                          </th>
                          <th className="py-2 px-3 font-medium">
                            {t.contacts.colSource}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {previewRows.map((row) => (
                          <tr key={row.rowNumber} className="bg-white">
                            <td className="py-2 px-3">
                              <p className="font-medium text-slate-900">
                                {row.firstName} {row.lastName}
                              </p>
                              {row.jobTitle && (
                                <p className="text-[11px] text-slate-500">
                                  {row.jobTitle}
                                </p>
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                              {row.companyName || '—'}
                            </td>
                            <td className="py-2 px-3 text-slate-600">
                              <p className="truncate max-w-[200px]">
                                {row.email || '—'}
                              </p>
                              {row.phone && (
                                <p className="text-[11px] font-mono text-slate-500">
                                  {row.phone}
                                </p>
                              )}
                            </td>
                            <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                              {t.enums.contactStatus[row.status]}
                            </td>
                            <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                              {t.enums.contactSource[row.source]}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Invalid Rows Detail */}
              {parseResult.invalidRows.length > 0 && (
                <div className="border border-amber-200 bg-amber-50/60 rounded-lg p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>{mt.errorsTitle(parseResult.invalidRows.length)}</span>
                  </p>
                  <ul className="space-y-1 max-h-28 overflow-y-auto text-[11px] text-amber-900">
                    {parseResult.invalidRows.slice(0, 15).map((errRow) => (
                      <li key={errRow.rowNumber} className="flex items-center gap-2">
                        <span className="font-mono font-semibold shrink-0">
                          {mt.rowLabel(errRow.rowNumber)}:
                        </span>
                        <span>{reasonLabel(errRow.reasonCode)}</span>
                        {errRow.rawPreview && (
                          <span className="text-amber-700 truncate">
                            ({errRow.rawPreview})
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer disabled:opacity-50"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={
              importing || !parseResult || parseResult.validRows.length === 0
            }
            onClick={handleImport}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>
              {importing
                ? mt.importingBtn
                : mt.importCountBtn(duplicateAnalysis.netToImport)}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
