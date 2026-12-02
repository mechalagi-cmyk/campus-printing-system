const { createClient } = window.supabase;

const supabaseClient = createClient(
  window.CAMPUSPRINT_CONFIG.url,
  window.CAMPUSPRINT_CONFIG.anonKey
);
const form = document.getElementById('printForm');
const errorBox = document.getElementById('formError');

const fileInput = document.getElementById('printFile');
const fileInfo = document.getElementById('fileInfo');
const documentNameInput = document.getElementById('documentNameInput');

fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];

  fileInfo.textContent = '';
  documentNameInput.value = '';

  if (!file) return;

  const allowedExtensions = ['pdf', 'doc', 'docx'];
  const extension = file.name.split('.').pop().toLowerCase();
  const maxSize = 10 * 1024 * 1024;

  if (!allowedExtensions.includes(extension)) {
    fileInfo.textContent = 'Please select a PDF, DOC, or DOCX file.';
    fileInput.value = '';
    return;
  }

  if (file.size > maxSize) {
    fileInfo.textContent = 'File size must not exceed 10 MB.';
    fileInput.value = '';
    return;
  }

  documentNameInput.value = file.name;

  const fileSize = (file.size / (1024 * 1024)).toFixed(2);

  fileInfo.textContent =
    `✓ ${file.name} (${fileSize} MB)`;
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox.textContent = '';

  const button = document.getElementById('submitBtn');
  const file = fileInput.files[0];

  if (!file) {
    errorBox.textContent = 'Please select a document to upload.';
    return;
  }

  button.disabled = true;
  button.textContent = 'Uploading...';

  try {
    const allowedTypes = {
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    };

    const extension = file.name.split('.').pop().toLowerCase();
    const expectedType = allowedTypes[extension];

    if (!expectedType || file.size > 10 * 1024 * 1024) {
      throw new Error('Invalid file type or file size. Maximum size is 10 MB.');
    }

    // Step 1: Request a signed upload URL from our server.
    const uploadUrlResponse = await fetch('/api/create-upload.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        file_name: file.name,
        file_size: file.size,
        file_type: expectedType
      })
    });

    const uploadUrlResult = await uploadUrlResponse.json();

    if (!uploadUrlResponse.ok) {
      throw new Error(uploadUrlResult.error || 'Could not prepare file upload.');
    }

    // Step 2: Upload the actual file to private Supabase Storage.
    const { error: uploadError } = await supabaseClient.storage
      .from('print-files')
      .uploadToSignedUrl(
        uploadUrlResult.file_path,
        uploadUrlResult.token,
        file,
        { contentType: expectedType }
      );

    if (uploadError) {
      throw new Error('File upload failed: ' + uploadError.message);
    }

    // Step 3: Submit the order and its file information.
    const data = Object.fromEntries(new FormData(form).entries());

    data.file_path = uploadUrlResult.file_path;
    data.file_name = file.name;
    data.file_size = file.size;

    const response = await fetch('/api/submit-request.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Order submission failed.');
    }

   document.getElementById('queueNumber').textContent = result.order.queue_code;
    form.closest('.content-grid').hidden = true;
    document.getElementById('successPanel').hidden = false;

    window.scrollTo({ top: 0, behavior: 'smooth' });

  } catch (error) {
    console.error('Print order error:', error);
    errorBox.textContent = error.message;
  } finally {
    button.disabled = false;
    button.innerHTML = 'Submit request <span>→</span>';
  }
});

document.getElementById('newRequest').addEventListener('click', () => {
  form.reset(); form.closest('.content-grid').hidden = false;
  document.getElementById('successPanel').hidden = true;
  window.scrollTo({top: 0, behavior: 'smooth'});
});
