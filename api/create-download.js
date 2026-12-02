import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Method not allowed'
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({
      error: 'Server configuration is missing.'
    });
  }

  const authorization = req.headers.authorization || '';
  const accessToken = authorization.startsWith('Bearer ')
    ? authorization.slice(7)
    : '';

  if (!accessToken) {
    return res.status(401).json({
      error: 'Authentication required.'
    });
  }

  const { order_id } = req.body || {};

  if (
    typeof order_id !== 'string' ||
    !/^[0-9a-f-]{36}$/i.test(order_id)
  ) {
    return res.status(400).json({
      error: 'Invalid order ID.'
    });
  }

  try {
    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Verify the logged-in user.
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser(accessToken);

    if (authError || !user) {
      return res.status(401).json({
        error: 'Invalid or expired session.'
      });
    }

    // Verify administrator role.
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profileError || profile?.role !== 'admin') {
      return res.status(403).json({
        error: 'Administrator access required.'
      });
    }

    // Retrieve the file path from the order record.
    const { data: order, error: orderError } = await supabase
      .from('print_orders')
      .select('file_path, file_name')
      .eq('id', order_id)
      .single();

    if (orderError || !order?.file_path) {
      return res.status(404).json({
        error: 'Document not found.'
      });
    }

    // Generate a temporary download link (60 seconds).
    const { data: signedFile, error: signedUrlError } =
      await supabase.storage
        .from('print-files')
        .createSignedUrl(order.file_path, 60, {
          download: order.file_name || true
        });

    if (signedUrlError || !signedFile?.signedUrl) {
      console.error('Signed download error:', signedUrlError);

      return res.status(500).json({
        error: 'Could not generate document link.'
      });
    }

    return res.status(200).json({
      signedUrl: signedFile.signedUrl
    });

  } catch (error) {
    console.error('Create download API error:', error);

    return res.status(500).json({
      error: 'The server could not process your request.'
    });
  }
}
