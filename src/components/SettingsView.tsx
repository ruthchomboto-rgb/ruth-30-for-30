import { useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Edit3,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  Shield,
} from 'lucide-react';
import {
  AppSettings,
  PlannerData,
  SectionConfig,
} from '../types/planner';
import { COLOR_SWATCHES, SECTION_ICON_OPTIONS } from '../lib/defaults';
import {
  exportFullBackupJson,
  exportTransactionsCsv,
  importFullBackupJson,
} from '../lib/storage';
import { SectionIcon } from './SectionIcon';
import { Modal } from './Modal';

interface SettingsViewProps {
  data: PlannerData;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSaveSection: (section: SectionConfig) => void;
  onReorderSection: (id: string, dir: 'up' | 'down') => void;
  onDeleteSection: (id: string) => void;
  onReplaceAllData: (next: PlannerData) => void;
  onLoadSamples: () => void;
  onClearAll: () => void;
  onShowNotice: (msg: string) => void;
}

export function SettingsView({
  data,
  onUpdateSettings,
  onSaveSection,
  onReorderSection,
  onDeleteSection,
  onReplaceAllData,
  onLoadSamples,
  onClearAll,
  onShowNotice,
}: SettingsViewProps) {
  const importRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const [secModal, setSecModal] = useState(false);
  const [editingSec, setEditingSec] = useState<SectionConfig | null>(null);
  const [sName, setSName] = useState('');
  const [sDesc, setSDesc] = useState('');
  const [sColor, setSColor] = useState(COLOR_SWATCHES[0].value);
  const [sIcon, setSIcon] = useState('star');

  const sortedSections = data.sections.slice().sort((a, b) => a.order - b.order);

  const openAddSection = () => {
    setEditingSec(null);
    setSName('');
    setSDesc('');
    setSColor(COLOR_SWATCHES[0].value);
    setSIcon('star');
    setSecModal(true);
  };

  const openEditSection = (sec: SectionConfig) => {
    setEditingSec(sec);
    setSName(sec.name);
    setSDesc(sec.description);
    setSColor(sec.color);
    setSIcon(sec.icon);
    setSecModal(true);
  };

  const submitSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName.trim()) return;
    if (editingSec) {
      onSaveSection({
        ...editingSec,
        name: sName.trim(),
        description: sDesc.trim() || 'Custom life section.',
        color: sColor,
        icon: sIcon,
      });
    } else {
      onSaveSection({
        id: `custom-${Date.now()}`,
        name: sName.trim(),
        description: sDesc.trim() || 'Custom life section.',
        color: sColor,
        icon: sIcon,
        type: 'custom',
        order: data.sections.length,
        visible: true,
      });
    }
    setSecModal(false);
  };

  const handleExport = async () => {
    await exportFullBackupJson(data);
    onUpdateSettings({ lastExportedAt: new Date().toISOString() });
    onShowNotice('Full backup downloaded (includes your Vision Board photos).');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importFullBackupJson(file);
      onReplaceAllData(imported);
      onShowNotice('Backup restored successfully.');
    } catch (err) {
      onShowNotice(err instanceof Error ? err.message : 'Could not import this backup file.');
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  return (
    <div className="space-y-8 soft-reveal">
      <div>
        <h1 className="font-serif text-[36px] leading-tight font-medium text-[#2F2427]">
          Customize & Backup
        </h1>
        <p className="text-sm text-[#756568] mt-1">
          Personalize your sections, colors, and butterflies — and keep safe backups of everything.
        </p>
      </div>

      <section className="bg-gradient-to-br from-[#FDF2F5] to-white rounded-3xl border border-[#E9DFDC] p-6">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#96455E] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
              Private on-device storage & easy backup
            </h2>
            <p className="text-sm text-[#5E4F53] mt-1.5 leading-relaxed max-w-2xl">
              Because cloud sync wasn’t enabled, your entries save privately right inside this browser on this device (nothing leaves your device automatically). To move your planner between your laptop, phone, and iPad, download a backup below into your iCloud Drive or Google Drive and import it on your other device.
            </p>
            {data.settings.lastExportedAt ? (
              <p className="text-xs text-[#756568] mt-2">
                Last backup downloaded: {new Date(data.settings.lastExportedAt).toLocaleString()}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-white flex items-center gap-2 cursor-pointer"
            style={{ backgroundColor: data.settings.accentColor }}
          >
            <Download className="w-4 h-4" />
            Export full backup (JSON)
          </button>

          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#2F2427] bg-white border border-[#E5D7D4] hover:bg-[#F6F1EE] flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Restore backup
          </button>

          <button
            type="button"
            onClick={() => exportTransactionsCsv(data.transactions, data.budgetCategories)}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#2F2427] bg-white border border-[#E5D7D4] hover:bg-[#F6F1EE] flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export finances CSV
          </button>
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-[#E9DFDC] p-6 space-y-5">
        <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
          Appearance & personal details
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Your name</label>
            <input
              type="text"
              value={data.settings.ownerName}
              onChange={(e) => onUpdateSettings({ ownerName: e.target.value })}
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">App title</label>
            <input
              type="text"
              value={data.settings.appTitle}
              onChange={(e) => onUpdateSettings({ appTitle: e.target.value })}
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Welcome note</label>
            <input
              type="text"
              value={data.settings.tagline}
              onChange={(e) => onUpdateSettings({ tagline: e.target.value })}
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">30th birthday date</label>
            <input
              type="date"
              value={data.settings.birthdayDate}
              onChange={(e) => onUpdateSettings({ birthdayDate: e.target.value })}
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#F4ECE9]">
          <div>
            <span className="text-sm font-medium text-[#2F2427] block">Primary accent colour</span>
            <span className="text-xs text-[#756568]">Used for buttons, active tabs, and progress highlights.</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {COLOR_SWATCHES.map((sw) => (
              <button
                key={sw.value}
                type="button"
                onClick={() => onUpdateSettings({ accentColor: sw.value })}
                className={`w-8 h-8 rounded-full cursor-pointer transition-transform ${
                  data.settings.accentColor === sw.value
                    ? 'ring-2 ring-offset-2 ring-[#2F2427] scale-105'
                    : ''
                }`}
                style={{ backgroundColor: sw.value }}
                aria-label={sw.name}
                title={sw.name}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#F4ECE9]">
          <div>
            <span className="text-sm font-medium text-[#2F2427] block">Fluttering baby pink butterflies</span>
            <span className="text-xs text-[#756568]">Small decorative butterflies gently drifting along the screen edges.</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={data.settings.showButterflies}
            onClick={() => onUpdateSettings({ showButterflies: !data.settings.showButterflies })}
            className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
              data.settings.showButterflies ? 'bg-[#D88AA3]' : 'bg-[#DED3D0]'
            }`}
          >
            <span
              className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                data.settings.showButterflies ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-[#E9DFDC] p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#2F2427]">
              Sections ({sortedSections.length})
            </h2>
            <p className="text-xs text-[#756568] mt-0.5">
              Add, rename, recolour, reorder, or remove any section.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddSection}
            className="min-h-[38px] px-3.5 rounded-xl text-xs font-medium bg-[#FDF2F5] text-[#96455E] hover:bg-[#F7E0E7] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add section
          </button>
        </div>

        <div className="divide-y divide-[#F1E8E6]">
          {sortedSections.map((sec, idx) => (
            <div key={sec.id} className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${sec.color}1C`, color: sec.color }}
                >
                  <SectionIcon name={sec.icon} className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#2F2427] truncate">{sec.name}</p>
                  <p className="text-xs text-[#756568] truncate">{sec.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => onReorderSection(sec.id, 'up')}
                  className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#756568] hover:bg-[#F6F1EE] disabled:opacity-30 cursor-pointer"
                  aria-label="Move up"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === sortedSections.length - 1}
                  onClick={() => onReorderSection(sec.id, 'down')}
                  className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#756568] hover:bg-[#F6F1EE] disabled:opacity-30 cursor-pointer"
                  aria-label="Move down"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEditSection(sec)}
                  className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
                  aria-label={`Edit ${sec.name}`}
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSection(sec.id)}
                  className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#756568] hover:text-[#A8485D] hover:bg-[#FDF2F5] cursor-pointer"
                  aria-label={`Delete ${sec.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-3xl border border-[#E9DFDC] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-medium text-[#2F2427]">Sample entries & reset</h2>
          <p className="text-xs text-[#756568] mt-0.5">
            Preview charts and trackers with editable examples, or clear back to a clean slate anytime.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSamples}
            className="px-4 py-2 rounded-xl text-xs font-medium bg-[#F6F1EE] text-[#2F2427] hover:bg-[#EDE3DF] cursor-pointer"
          >
            Load sample entries
          </button>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="px-4 py-2 rounded-xl text-xs font-medium text-[#A8485D] bg-[#FDF2F5] hover:bg-[#F7DFE7] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear all data
          </button>
        </div>
      </section>

      <Modal
        open={secModal}
        onClose={() => setSecModal(false)}
        title={editingSec ? 'Edit section' : 'Add new section'}
      >
        <form onSubmit={submitSection} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Section name</label>
            <input
              type="text"
              required
              value={sName}
              onChange={(e) => setSName(e.target.value)}
              placeholder="e.g. Friends & Community"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Short description</label>
            <input
              type="text"
              value={sDesc}
              onChange={(e) => setSDesc(e.target.value)}
              placeholder="What belongs here?"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-2">Colour</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw.value}
                  type="button"
                  onClick={() => setSColor(sw.value)}
                  className={`w-8 h-8 rounded-full cursor-pointer transition-transform ${
                    sColor === sw.value ? 'ring-2 ring-offset-2 ring-[#2F2427] scale-105' : ''
                  }`}
                  style={{ backgroundColor: sw.value }}
                  aria-label={sw.name}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-2">Icon</label>
            <div className="grid grid-cols-8 gap-2">
              {SECTION_ICON_OPTIONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setSIcon(ic)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border cursor-pointer ${
                    sIcon === ic
                      ? 'bg-[#FDF2F5] border-[#B45A76] text-[#96455E]'
                      : 'border-[#EFE6E3] text-[#756568] hover:bg-[#F6F1EE]'
                  }`}
                  aria-label={ic}
                >
                  <SectionIcon name={ic} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSecModal(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: data.settings.accentColor }}
            >
              Save section
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear all entries?"
        description="This removes your saved goals, events, budgets, journals, gratitude bubbles, and uploaded photos from this browser. Download a backup first if you want to keep a copy."
      >
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setConfirmClear(false)}
            className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onClearAll();
              setConfirmClear(false);
            }}
            className="px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-[#A8485D] cursor-pointer"
          >
            Clear everything
          </button>
        </div>
      </Modal>
    </div>
  );
}
