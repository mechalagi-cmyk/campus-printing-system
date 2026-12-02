
let supabaseClient;
let currentRequests = [];

const loginPanel = document.getElementById('loginPanel');
const dashboard = document.getElementById('dashboard');

const statuses = [
  'Pending',
  'Accepted',
  'Processing',
  'Ready for Pickup',
  'Completed',
  'Rejected'
];

function showError(id, message) {
  document.getElementById(id).textContent = message;
}

async function init() {
  if (!window.CAMPUSPRINT_CONFIG?.url || !window.CAMPUSPRINT_CONFIG?.anonKey) {
    showError('loginError', 'Supabase configuration is missing. Check config.js.');
    return;
  }

  supabaseClient = window.supabase.createClient(
    window.CAMPUSPRINT_CONFIG.url,
    window.CAMPUSPRINT_CONFIG.anonKey
  );

  const { data: { session } } = await supabaseClient.auth.getSession();

  if (session) {
    await verifyAdmin();
  }
}

async function verifyAdmin() {
  const { data: { user } } = await supabaseClient.auth.getUser();

  if (!user) return;

  const { data: profile, error } = await supabaseClient
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (error || profile?.role !== 'admin') {
    await supabaseClient.auth.signOut();
    showError('loginError', 'This account does not have administrator access.');
    return;
  }

  loginPanel.hidden = true;
  dashboard.hidden = false;

  await loadRequests();
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('loginError', '');

  if (!supabaseClient) {
    showError('loginError', 'Supabase configuration is missing.');
    return;
  }

  const email = document.getElementById('adminEmail').value;
  const password = document.getElementById('adminPassword').value;

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showError('loginError', error.message);
    return;
  }

  await verifyAdmin();
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await supabaseClient.auth.signOut();
  dashboard.hidden = true;
  loginPanel.hidden = false;
});

document.getElementById('refreshBtn').addEventListener('click', loadRequests);
document.getElementById('searchInput').addEventListener('input', renderRows);
document.getElementById('statusFilter').addEventListener('change', renderRows);

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

async function loadRequests() {
  const { data, error } = await supabaseClient
    .from('print_orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    document.getElementById('requestRows').innerHTML =
      `<tr><td colspan="7" class="empty">${escapeHtml(error.message)}</td></tr>`;
    return;
  }

  currentRequests = data || [];

  document.getElementById('totalStat').textContent = currentRequests.length;

  document.getElementById('waitingStat').textContent =
    currentRequests.filter(r => r.order_status === 'Pending').length;

  document.getElementById('progressStat').textContent =
    currentRequests.filter(r =>
      ['Accepted', 'Processing', 'Ready for Pickup'].includes(r.order_status)
    ).length;

  document.getElementById('doneStat').textContent =
    currentRequests.filter(r => r.order_status === 'Completed').length;

  renderRows();
}

function renderRows() {
  const query = document.getElementById('searchInput').value.toLowerCase();
  const selectedStatus = document.getElementById('statusFilter').value;

  const rows = currentRequests.filter(r => {
    const matchesStatus = !selectedStatus || r.order_status === selectedStatus;

    const searchable = [
      r.id,
      r.customer_name,
      r.customer_email,
      r.document_name
    ].join(' ').toLowerCase();

    return matchesStatus && searchable.includes(query);
  });

  document.getElementById('tableFoot').textContent =
    `Showing ${rows.length} of ${currentRequests.length} requests`;

  document.getElementById('requestRows').innerHTML = rows.length
    ? rows.map(r => `
      <tr>
        <td><b class="queue-chip">${escapeHtml(r.queue_code || 'N/A')}</b></td>
        <td>
          <b>${escapeHtml(r.customer_name)}</b>
          <small>${escapeHtml(r.customer_email)}</small>
        </td>
<td>
  <b>${escapeHtml(r.document_name)}</b>
  <small>${escapeHtml(r.print_type)} · ${escapeHtml(r.number_of_copies)} copies</small>
  ${
    r.file_path
      ? `<button type="button" onclick="viewDocument('${r.id}')">
           View / Download
         </button>`
      : '<small>No document attached</small>'
  }
</td>
        <td>
          ${escapeHtml(r.paper_size)} · ${escapeHtml(r.paper_type)}
          <small>${escapeHtml(r.ink_color)}</small>
        </td>
        <td>
          ${new Date(r.created_at).toLocaleDateString('id-ID')}
          <small>${new Date(r.created_at).toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit'
          })}</small>
        </td>
        <td>
          <span class="status ${statusClass(r.order_status)}">
            ${escapeHtml(r.order_status)}
          </span>
        </td>
        <td>
          <select class="status-select"
            aria-label="Update status"
            onchange="updateStatus('${r.id}', this.value)">
            ${statuses.map(s =>
              `<option value="${s}" ${s === r.order_status ? 'selected' : ''}>${s}</option>`
            ).join('')}
          </select>
        </td>
      </tr>
    `).join('')
    : '<tr><td colspan="7" class="empty">No requests found.</td></tr>';
}

function statusClass(status) {
  if (status === 'Completed') return 'done';
  if (['Accepted', 'Processing', 'Ready for Pickup'].includes(status)) return 'progress';
  if (status === 'Rejected') return 'rejected';
  return 'waiting';
}

window.updateStatus = async (id, status) => {
  const { error } = await supabaseClient
    .from('print_orders')
    .update({ order_status: status })
    .eq('id', id);

  if (error) {
    alert('Could not update status: ' + error.message);
  } else {
    await loadRequests();
  }
};

window.viewDocument = async function(orderId) {
  const newTab = window.open('about:blank', '_blank');

  try {
    const {
      data: { session },
      error: sessionError
    } = await supabaseClient.auth.getSession();

    if (sessionError || !session) {
      throw new Error('Your session has expired. Please log in again.');
    }

    const response = await fetch('/api/create-download', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        order_id: orderId
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Could not open document.');
    }

    if (newTab) {
      newTab.location.href = result.signedUrl;
    } else {
      window.location.href = result.signedUrl;
    }

  } catch (error) {
    if (newTab) newTab.close();

    alert(error.message);
  }
};
init();
