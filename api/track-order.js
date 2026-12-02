
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({
      error: 'Server configuration is missing.'
    });
  }

  const { order_id, student_id } = req.body || {};

  if (
    typeof order_id !== 'string' ||
    !order_id.trim() ||
    typeof student_id !== 'string' ||
    !student_id.trim()
  ) {
    return res.status(400).json({
      error: 'Please enter your order ID and student ID.'
    });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data, error } = await supabase
      .from('print_orders')
      .select('id, customer_name, document_name, order_status, created_at')
      .eq('id', order_id.trim())
      .eq('student_id', student_id.trim())
      .maybeSingle();

    if (error) {
      console.error('Tracking error:', error);
      return res.status(500).json({
        error: 'Could not retrieve order information.'
      });
    }

    if (!data) {
      return res.status(404).json({
        error: 'Order not found. Please check your Order ID and Student ID.'
      });
    }

    return res.status(200).json({
      order: data
    });

  } catch (error) {
    console.error('Tracking API error:', error);

    return res.status(500).json({
      error: 'The server could not process your request.'
    });
  }
}
