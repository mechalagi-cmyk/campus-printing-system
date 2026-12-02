
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({
      error: 'Server configuration is missing.'
    });
  }

  const { email } = req.body || {};

  if (
    typeof email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return res.status(400).json({
      error: 'Please enter a valid email address.'
    });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data, error } = await supabase
      .from('print_orders')
      .select(`
        queue_code,
        document_name,
        print_type,
        paper_size,
        number_of_copies,
        order_status,
        created_at
      `)
      .eq('customer_email', email.trim())
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Order history error:', error);
      return res.status(500).json({
        error: 'Could not retrieve order history.'
      });
    }

    return res.status(200).json({
      orders: data || []
    });

  } catch (error) {
    console.error('Order history API error:', error);

    return res.status(500).json({
      error: 'The server could not process your request.'
    });
  }
}
