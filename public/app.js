const form = document.getElementById('printForm');
const errorBox = document.getElementById('formError');
form.addEventListener('submit', async (event) => {
  event.preventDefault(); errorBox.textContent = '';
  const button = document.getElementById('submitBtn');
  button.disabled = true; button.innerHTML = 'Submitting...';
  const data = Object.fromEntries(new FormData(form).entries());
  try {
    const response = await fetch('/api/submit-request.js', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(data) });
    const responseText = await response.text();
    let result = {};
    try {
      result = responseText ? JSON.parse(responseText) : {};
    } catch {
      throw new Error('Server tidak merespons dengan format yang valid. Periksa konfigurasi aplikasi.');
    }
    if (!response.ok) throw new Error(result.error || 'Something went wrong.');
  document.getElementById('queueNumber').textContent = result.order.id;
    form.closest('.content-grid').hidden = true;
    document.getElementById('successPanel').hidden = false;
    window.scrollTo({top: 0, behavior: 'smooth'});
  } catch (error) { errorBox.textContent = error.message; }
  finally { button.disabled = false; button.innerHTML = 'Submit request <span>→</span>'; }
});
document.getElementById('newRequest').addEventListener('click', () => {
  form.reset(); form.closest('.content-grid').hidden = false;
  document.getElementById('successPanel').hidden = true;
  window.scrollTo({top: 0, behavior: 'smooth'});
});
