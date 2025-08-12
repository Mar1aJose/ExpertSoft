
const API = (path) => `${window.API_BASE}${path}`;

const tbody = document.querySelector('#tbl tbody');
const form = document.querySelector('#customer-form');
const resetBtn = document.querySelector('#reset');

const statusEl = document.createElement('div');
statusEl.style.margin = '8px 0';
statusEl.style.padding = '10px';
statusEl.style.borderRadius = '8px';
statusEl.style.display = 'none';
document.querySelector('main').prepend(statusEl);

function showStatus(msg, isError=false){
  statusEl.textContent = msg;
  statusEl.style.display = 'block';
  statusEl.style.background = isError ? '#fee2e2' : '#e0f2fe';
  statusEl.style.color = isError ? '#991b1b' : '#075985';
  setTimeout(() => { statusEl.style.display = 'none'; }, 4000);
}

async function safeFetch(url, options){
  try{
    const res = await fetch(url, options);
    if(!res.ok){
      const txt = await res.text();
      throw new Error(`${res.status} ${res.statusText} - ${txt}`);
    }
    return res;
  }catch(err){
    console.error('Fetch error:', err);
    showStatus(`Cannot connect to API at ${window.API_BASE}. Is the backend running?`, true);
    throw err;
  }
}

async function loadCustomers(){
  const res = await safeFetch(API('/api/customers'));
  const items = await res.json();
  tbody.innerHTML = items.map(c => `
    <tr>
      <td>${c.customer_id}</td>
      <td>${c.first_name} ${c.last_name}</td>
      <td>${c.document_number}</td>
      <td>${c.email ?? ''}</td>
      <td>${c.phone ?? ''}</td>
      <td class="actions">
        <button onclick='edit(${JSON.stringify(c)})'>Edit</button>
        <button onclick='removeC(${c.customer_id})'>Delete</button>
      </td>
    </tr>
  `).join('');
}

function edit(c){
  customer_id.value = c.customer_id;
  first_name.value = c.first_name;
  last_name.value = c.last_name;
  document_number.value = c.document_number;
  email.value = c.email || '';
  phone.value = c.phone || '';
  first_name.focus();
}

async function removeC(id){
  if(!confirm('Delete customer?')) return;
  await safeFetch(API('/api/customers/'+id), { method:'DELETE' });
  await loadCustomers();
  form.reset();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = {
    first_name: first_name.value.trim(),
    last_name: last_name.value.trim(),
    document_number: document_number.value.trim(),
    email: email.value.trim(),
    phone: phone.value.trim()
  };
  if(customer_id.value){
    await safeFetch(API('/api/customers/'+customer_id.value), {
      method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data)
    });
  }else{
    await safeFetch(API('/api/customers'), {
      method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data)
    });
  }
  await loadCustomers();
  form.reset();
});

// Health check on load
(async () => {
  try{
    await safeFetch(API('/api/health'));
    showStatus('API connected ✔');
    await loadCustomers();
  }catch(e){
    // Already handled in safeFetch
  }
})();
