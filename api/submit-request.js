
import { createClient } from '@supabase/supabase-js';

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

  const {
    student_name,
    student_id,
    email,
    document_name,
    print_type,
    paper_size,
    paper_type,
    ink_type,
    number_of_pages,
    pages,
    copies,
    notes,
    file_path,
    file_name,
    file_size
  } = req.body || {};

  const requiredFields = [
    student_name,
    student_id,
    document_name,
    print_type,
    paper_size,
    paper_type,
    ink_type
  ];

  if (!requiredFields.every(
    value => typeof value === 'string' && value.trim()
  )) {
    return res.status(400).json({
      error: 'Please complete all required fields.'
    });
  }

  const pageCount = Number(number_of_pages ?? pages ?? 1);
  const copyCount = Number(copies ?? 1);
  const uploadedFileSize = Number(file_size);

  if (!Number.isInteger(pageCount) || pageCount < 1) {
    return res.status(400).json({
      error: 'Number of pages must be at least 1.'
    });
  }

  if (!Number.isInteger(copyCount) || copyCount < 1 || copyCount > 500) {
    return res.status(400).json({
      error: 'Number of copies must be between 1 and 500.'
    });
  }

  if (
    typeof file_name !== 'string' ||
    !file_name.trim() ||
    typeof file_path !== 'string' ||
    !/^orders\/[0-9a-f-]{36}\.(pdf|doc|docx)$/i.test(file_path) ||
    !Number.isInteger(uploadedFileSize) ||
    uploadedFileSize < 1 ||
    uploadedFileSize > MAX_FILE_SIZE
  ) {
    return res.status(400).json({
      error: 'Uploaded file information is invalid.'
    });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: uploadedFile, error: fileCheckError } = await supabase.storage
      .from('print-files')
      .list('orders', {
        search: file_path.split('/').pop()
      });

    if (
      fileCheckError ||
      !uploadedFile ||
      !uploadedFile.some(item => item.name === file_path.split('/').pop())
    ) {
      return res.status(400).json({
        error: 'Uploaded file could not be verified. Please upload again.'
      });
    }

    const payload = {
      customer_name: student_name.trim(),
      student_id: student_id.trim(),
      customer_email: typeof email === 'string' ? email.trim() : '',
      document_name: document_name.trim(),
      print_type: print_type.trim(),
      paper_size: paper_size.trim(),
      paper_type: paper_type.trim(),
      ink_color: ink_type.trim(),
      number_of_pages: pageCount,
      number_of_copies: copyCount,
      additional_notes: typeof notes === 'string' ? notes.trim() : '',
      order_status: 'Pending',
      file_path,
      file_name: file_name.trim(),
      file_size: uploadedFileSize
    };

    const { data, error } = await supabase
      .from('print_orders')
      .insert(payload)
      .select('id, student_id, queue_code, order_status, created_at')
      .single();

    if (error) {
      console.error('Supabase insert error:', error);
      return res.status(500).json({
        error: 'Order could not be saved. Please check the database configuration.'
      });
    }

    return res.status(201).json({
      message: 'Print order submitted successfully.',
      order: data
    });

  } catch (error) {
    console.error('API error:', error);

    return res.status(500).json({
      error: 'The server could not process this order.'
    });
  }
}
