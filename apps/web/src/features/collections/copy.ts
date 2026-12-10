export const copy = {
  loading: 'Loading your checklist…', unavailable: 'This link is unavailable. Check the link or ask for a new one.',
  refresh: 'Refresh checklist', code: 'Six-digit access code', unlock: 'Open checklist',
  invalid: 'Check your access code and try again.', limited: 'Too many attempts. Try again in a minute.',
  required: 'Required', optional: 'Optional', replace: 'Please replace this file', choose: 'Choose file',
  camera: 'Take photo', send: 'Upload file', resume: 'Resume upload', cancel: 'Cancel upload',
  different: 'Select the original file to resume this upload.', checking: 'Checking file…',
  error: 'Upload interrupted. Check the upload status before retrying.',
  invalidFile: 'Choose a valid file within the listed limits.', finalizing: 'Verifying file…',
  done: 'Files submitted', note: 'Your required files are in. You can return to this link to check the review.',
  status: { pending: 'Needed', sent_back: 'Replacement needed', uploaded: 'Received', accepted: 'Accepted', waived: 'Waived' },
  types: { 'application/pdf': 'PDF', 'image/jpeg': 'JPEG', 'image/png': 'PNG' },
  rules: (types: string, size: number, count: number, max: number) =>
    types + ' · ' + (size >= 1048576 ? Number((size / 1048576).toFixed(2)) + ' MiB' : size + ' bytes') + ' per file · ' + count + ' of ' + max + ' received',
  progress: (percent: number) => percent + '% uploaded',
  empty: 'Choose a file before uploading.', retry: 'Check upload status',
};
