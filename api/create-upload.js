
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const ALLOWED_TYPES = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({
      error: 'Supabase configuration is missing.'
    });
  }

  const { file_name, file_size, file_type } = req.body || {};

  if (
    typeof file_name !== 'string' ||
    !file_name.trim() ||
    !Number.isInteger(file_size) ||
    file_size < 1 ||
    file_size > MAX_FILE_SIZE
  ) {
    return res.status(400).json({
      error: 'Invalid file name or file size. Maximum size is 10 MB.'
    });
  }

  const extension = file_name.split('.').pop().toLowerCase();
  const expectedType = ALLOWED_TYPES[extension];

  if (!expectedType || file_type !== expectedType) {
    return res.status(400).json({
      error: 'Only PDF, DOC, and DOCX files are allowed.'
    });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    const filePath = `orders/${randomUUID()}.${extension}`;

    const { data, error } = await supabase.storage
      .from('print-files')
      .createSignedUploadUrl(filePath);

    if (error) {
      console.error('Signed upload error:', error);
      return res.status(500).json({
        error: 'Could not prepare file upload.'
      });
    }

  return res.status(200).json({
  message: 'Upload URL created successfully.',
  token: data.token,
  file_path: filePath
});

  } catch (error) {
    console.error('Create upload API error:', error);

    return res.status(500).json({
      error: 'The server could not prepare the upload.'
    });
  }
}
