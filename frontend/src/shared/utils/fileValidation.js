export const KYB_DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;
export const CAMPAIGN_VIDEO_MAX_BYTES = 50 * 1024 * 1024;

const KYB_ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
]);

const KYB_ALLOWED_EXTENSIONS = new Set(['pdf', 'png', 'jpg', 'jpeg']);

const VIDEO_ALLOWED_MIME_TYPES = new Set([
  'video/mp4',
  'application/mp4',
  'video/webm',
]);

const VIDEO_ALLOWED_EXTENSIONS = new Set(['mp4', 'webm']);

function getFileExtension(filename) {
  const parts = String(filename || '').toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() : '';
}

export function formatFileSize(bytes) {
  const size = Number(bytes) || 0;
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

export function validateKybDocumentFile(file) {
  if (!file) return { ok: false, errorType: 'required' };

  const mime = String(file.type || '').toLowerCase();
  const ext = getFileExtension(file.name);
  const validType = (mime && KYB_ALLOWED_MIME_TYPES.has(mime)) || KYB_ALLOWED_EXTENSIONS.has(ext);
  if (!validType) {
    return { ok: false, errorType: 'type' };
  }

  if (Number(file.size || 0) > KYB_DOCUMENT_MAX_BYTES) {
    return { ok: false, errorType: 'size' };
  }

  return { ok: true, errorType: null };
}

export function validateCampaignVideoFile(file) {
  if (!file) return { ok: false, errorType: 'required' };

  const mime = String(file.type || '').toLowerCase();
  const ext = getFileExtension(file.name);
  const validType = (mime && VIDEO_ALLOWED_MIME_TYPES.has(mime)) || VIDEO_ALLOWED_EXTENSIONS.has(ext);
  if (!validType) {
    return { ok: false, errorType: 'type' };
  }

  if (Number(file.size || 0) > CAMPAIGN_VIDEO_MAX_BYTES) {
    return { ok: false, errorType: 'size' };
  }

  return { ok: true, errorType: null };
}
