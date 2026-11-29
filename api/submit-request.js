import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  // Only accept POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Check Supabase configuration
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({
      error: 'Supabase configuration is missing.'
    });
  }

  // Read data from the student order form
  const {
    student_name,
    email,
    document_name,
    print_type,
    paper_size,
    paper_type,
    ink_type,
    number_of_pages,
    pages,
    copies,
    notes
  } = req.body || {};

  // Validate required text fields
  const requiredFields = [
    student_name,
    email,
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

  // Validate page and copy counts
  const pageCount = Number(number_of_pages ?? pages ?? 1);
  const copyCount = Number(copies ?? 1);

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

  // Map form fields to the print_orders table
  const payload = {
    customer_name: student_name.trim(),
    customer_email: email.trim(),
    document_name: document_name.trim(),
    print_type: print_type.trim(),
    paper_size: paper_size.trim(),
    paper_type: paper_type.trim(),
    ink_color: ink_type.trim(),
    number_of_pages: pageCount,
    number_of_copies: copyCount,
    additional_notes: typeof notes === 'string' ? notes.trim() : '',
    order_status: 'Pending'
  };

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data, error } = await supabase
      .from('print_orders')
      .insert(payload)
      .select('id, order_status, created_at')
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