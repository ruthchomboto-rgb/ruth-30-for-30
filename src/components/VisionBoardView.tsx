import { useEffect, useRef, useState } from 'react';
import { Upload, Trash2, Edit3, Image as ImageIcon } from 'lucide-react';
import { VisionItem } from '../types/planner';
import {
  compressImageFile,
  deleteVisionPhoto,
  getAllVisionPhotos,
  saveVisionPhoto,
} from '../lib/storage';
import { formatReadableDate, todayIso } from '../lib/dates';
import { Modal } from './Modal';

interface VisionBoardViewProps {
  items: VisionItem[];
  accentColor: string;
  onSaveItem: (item: VisionItem) => void;
  onDeleteItem: (id: string) => void;
}

const DEFAULT_INSPIRATION_IMG = '/src/assets/images/vision_botanical_card_1798637879262.jpg';

export function VisionBoardView({
  items,
  accentColor,
  onSaveItem,
  onDeleteItem,
}: VisionBoardViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [filterCat, setFilterCat] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<VisionItem | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCaption, setDraftCaption] = useState('');
  const [draftCat, setDraftCat] = useState('General');
  const [pendingDataUrl, setPendingDataUrl] = useState<string | null>(null);
  const [lightboxItem, setLightboxItem] = useState<VisionItem | null>(null);

  useEffect(() => {
    getAllVisionPhotos().then((loaded) => setPhotos(loaded));
  }, [items.length]);

  const categories = ['All', ...Array.from(new Set(items.map((i) => i.category).filter(Boolean)))];
  const visibleItems = items.filter((i) => filterCat === 'All' || i.category === filterCat);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressImageFile(file, 1200, 0.82);
      setEditing(null);
      setDraftTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
      setDraftCaption('');
      setDraftCat('Life & Joy');
      setPendingDataUrl(dataUrl);
      setModalOpen(true);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const openEdit = (item: VisionItem) => {
    setEditing(item);
    setDraftTitle(item.title);
    setDraftCaption(item.caption);
    setDraftCat(item.category);
    setPendingDataUrl(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = editing ? editing.id : `vis-${Date.now()}`;
    if (pendingDataUrl) {
      await saveVisionPhoto(id, pendingDataUrl);
      setPhotos((prev) => ({ ...prev, [id]: pendingDataUrl }));
    }
    onSaveItem({
      id,
      title: draftTitle.trim() || 'Untitled vision',
      caption: draftCaption.trim(),
      category: draftCat.trim() || 'General',
      hasDbBlob: editing ? editing.hasDbBlob : Boolean(pendingDataUrl),
      imageUrl: editing?.imageUrl,
      dateAdded: editing ? editing.dateAdded : todayIso(),
    });
    setModalOpen(false);
    setPendingDataUrl(null);
  };

  const handleDelete = async (id: string) => {
    await deleteVisionPhoto(id);
    setPhotos((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    onDeleteItem(id);
  };

  const getSrc = (item: VisionItem) => photos[item.id] || item.imageUrl || '';

  return (
    <div className="space-y-6 soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[36px] leading-tight font-medium text-[#2F2427]">
            Vision Board
          </h1>
          <p className="text-sm text-[#756568] mt-1">
            Upload photos of what you are building toward and add captions that ground you.
          </p>
        </div>
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-white flex items-center gap-2 cursor-pointer whitespace-nowrap hover:opacity-90 disabled:opacity-60"
            style={{ backgroundColor: accentColor }}
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Preparing...' : 'Upload photo'}
          </button>
        </div>
      </div>

      {categories.length > 1 ? (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                filterCat === cat
                  ? 'text-white'
                  : 'bg-white border border-[#E9DFDC] text-[#6E5E61] hover:border-[#DEC5CB]'
              }`}
              style={filterCat === cat ? { backgroundColor: accentColor } : undefined}
            >
              {cat}
            </button>
          ))}
        </div>
      ) : null}

      {visibleItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E9DFDC] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 bg-[#F4ECE9] min-h-[220px]">
            <img
              src={DEFAULT_INSPIRATION_IMG}
              alt="Soft baby pink ranunculus flowers in a matte cream vase by sheer linen curtains"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-8 flex flex-col justify-center">
            <h2 className="font-serif text-3xl font-medium text-[#2F2427]">
              Pin the life you’re praying for.
            </h2>
            <p className="text-sm text-[#756568] mt-2 max-w-md leading-relaxed">
              Add photos straight from your laptop, phone, or iPad—places to visit, graduation hopes, home corners, or birthday inspiration. Photos save privately in your browser’s larger local storage.
            </p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-6 self-start px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              Upload your first photo
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleItems.map((item) => {
            const src = getSrc(item);
            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl border border-[#E9DFDC] overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className="aspect-[4/3] bg-[#F5EEEC] overflow-hidden cursor-pointer block w-full"
                >
                  {src ? (
                    <img
                      src={src}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#BBA9A6]">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                  )}
                </button>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] text-[#756568]">
                      {item.category} · {formatReadableDate(item.dateAdded)}
                    </p>
                    <h3 className="font-serif text-xl font-medium text-[#2F2427] mt-1">
                      {item.title}
                    </h3>
                    {item.caption ? (
                      <p className="text-xs text-[#6E5E61] mt-1.5 leading-relaxed">
                        {item.caption}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-end gap-1 mt-4 pt-3 border-t border-[#F4ECE9]">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
                      aria-label="Edit caption"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#756568] hover:text-[#A8485D] hover:bg-[#FDF2F5] cursor-pointer"
                      aria-label="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit vision caption' : 'Add to vision board'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {pendingDataUrl ? (
            <div className="rounded-2xl overflow-hidden border border-[#E9DFDC] max-h-56 bg-[#F6F1EE]">
              <img
                src={pendingDataUrl}
                alt="Preview"
                className="w-full h-56 object-cover"
              />
            </div>
          ) : null}
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Title</label>
            <input
              type="text"
              required
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="e.g. Peaceful study corner"
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Category</label>
            <input
              type="text"
              value={draftCat}
              onChange={(e) => setDraftCat(e.target.value)}
              placeholder="Travel, Home, Graduation, Birthday..."
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#756568] mb-1.5">Caption</label>
            <textarea
              rows={3}
              value={draftCaption}
              onChange={(e) => setDraftCaption(e.target.value)}
              placeholder="Why this inspires you..."
              className="w-full rounded-xl border border-[#E5D7D4] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#B45A76]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm text-[#756568] hover:bg-[#F6F1EE] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              Save photo
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(lightboxItem)}
        onClose={() => setLightboxItem(null)}
        title={lightboxItem?.title || ''}
        description={lightboxItem ? `${lightboxItem.category} · ${formatReadableDate(lightboxItem.dateAdded)}` : undefined}
        maxWidthClass="max-w-2xl"
      >
        {lightboxItem ? (
          <div className="space-y-4">
            {getSrc(lightboxItem) ? (
              <img
                src={getSrc(lightboxItem)}
                alt={lightboxItem.title}
                className="w-full max-h-[60vh] object-contain rounded-2xl bg-[#F8F4F2]"
              />
            ) : null}
            {lightboxItem.caption ? (
              <p className="text-sm text-[#594A4E] leading-relaxed">{lightboxItem.caption}</p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
