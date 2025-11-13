// ===== Auth check =====
const username = sessionStorage.getItem('username');
const userrole = sessionStorage.getItem('userrole');
const userid   = Number(sessionStorage.getItem('userid') || 0);

if (!username || userrole !== 'admin') {
  sessionStorage.clear();
  window.location.href = 'index.html';
}

// ===== Modal helpers =====
const modalEdit = document.getElementById('edit-modal');
const modalAdd  = document.getElementById('add-found-modal');

function hideModal(m){ if(!m) return; m.classList.add('hidden'); m.setAttribute('aria-hidden','true'); m.style.display='none'; }
function showModal(m){ if(!m) return; m.classList.remove('hidden'); m.removeAttribute('aria-hidden'); m.style.display='flex'; }

let ACTION_IN_FLIGHT = false; // prevent duplicate prompts / requests

document.addEventListener('DOMContentLoaded', () => {
  hideModal(modalEdit);
  hideModal(modalAdd);

  document.getElementById('welcome-message').textContent = `Welcome, ${username}!`;

  // Tabs
  document.getElementById('nav-lost').addEventListener('click', () => showPage('lost'));
  document.getElementById('nav-found').addEventListener('click', () => showPage('found'));
  document.getElementById('nav-claimed').addEventListener('click', () => showPage('claimed'));
  document.getElementById('nav-add-found').addEventListener('click', () => {
    document.getElementById('add-found-form').reset();
    showModal(modalAdd);
  });

  // Logout
  document.getElementById('logout-button').addEventListener('click', () => {
    sessionStorage.clear();
    window.location.href = 'index.html';
  });

  // Modals
  document.querySelector('.close-button').addEventListener('click', () => hideModal(modalEdit));
  document.querySelector('.close-button-add').addEventListener('click', () => hideModal(modalAdd));
  document.getElementById('edit-form').addEventListener('submit', handleEditFormSubmit);
  document.getElementById('add-found-form').addEventListener('submit', handleAddFoundSubmit);

  showPage('lost');
});

// ===== Page/nav =====
function setActiveTab(tabId){
  document.querySelectorAll('.tabs .tab').forEach(b => b.classList.remove('active'));
  const el = document.getElementById(tabId);
  if (el) el.classList.add('active');
}

function showPage(pageId) {
  hideModal(modalEdit); hideModal(modalAdd);

  document.querySelectorAll('.page-content').forEach(p => p.classList.add('hidden'));
  const sec = document.getElementById(`page-${pageId}`);
  if (sec) sec.classList.remove('hidden');

  setActiveTab(
    pageId === 'lost' ? 'nav-lost' : pageId === 'found' ? 'nav-found' : 'nav-claimed'
  );

  if (pageId === 'lost')   fetchAdminItems('/api/items/lost',    'lost-items-list', 'lost');
  if (pageId === 'found')  fetchAdminItems('/api/items/found',   'found-items-list','found');
  if (pageId === 'claimed')fetchAdminItems('/api/items/claimed', 'claimed-items-list','claimed');
}

// ===== Data & render =====
async function fetchAdminItems(url, listId, type) {
  const list = document.getElementById(listId);
  list.innerHTML = '';
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load ${type} items`);
    const items = await res.json();

    if (!Array.isArray(items) || items.length === 0) {
      list.innerHTML = '<p>No items to display.</p>';
      return;
    }

    items.sort((a,b) => a.id - b.id);
    items.forEach(item => list.insertAdjacentHTML('beforeend', renderCard(item, type)));

    attachListDelegates(listId);
  } catch (err) {
    console.error(err);
    alert(`Error: ${err.message}`);
  }
}

function renderCard(item, type) {
	const imgHtml = item.imagePath
	    ? `<a href="/api/items/images/${item.imagePath}" class="img-link" target="_blank" rel="noopener">
         <img src="/api/items/images/${item.imagePath}" alt="${item.itemName}" class="item-image">
       </a>` : '';

  let adminBtns = `
    <button class="admin-btn edit-btn" data-id="${item.id}">Edit</button>
    <button class="admin-btn delete-btn" data-id="${item.id}">Delete</button>`;
  if (type !== 'claimed') adminBtns += `<button class="admin-btn claim-btn" data-id="${item.id}">Mark as Claimed</button>`;

  return `
    <div class="item-card ${type}" data-item-id="${item.id}">
      <h3>${item.itemName} (ID: ${item.id})</h3>
      ${imgHtml}
      <p><strong>Description:</strong> ${item.description ?? ''}</p>
      <p><strong>Location:</strong> ${item.location ?? ''}</p>
      <p><strong>Category:</strong> ${item.category ?? ''}</p>
      <p><strong>Date Reported:</strong> ${item.dateReported ?? ''}</p>
      <p><strong>Status:</strong> ${item.itemStatus ?? ''}</p>
      <p class="contact-info"><strong>Contact:</strong> ${item.reporterContact ?? ''}</p>
      <div class="admin-controls">${adminBtns}</div>
    </div>`;
}

// Single delegated listener to avoid duplicate popups
function attachListDelegates(listId) {
  const list = document.getElementById(listId);
  if (list._delegated) return;

  list.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const id = Number(btn.dataset.id);
    if (!id || ACTION_IN_FLIGHT) return;

    if (btn.classList.contains('delete-btn')) {
      ACTION_IN_FLIGHT = true;
      try {
        if (!confirm(`Delete item ID: ${id}?`)) return;
        const res = await fetch(`/api/items/${id}`, { method:'DELETE' });
        if (!res.ok) throw new Error('Failed to delete.');
        alert('Item deleted successfully.');
        refreshCurrentPage();
      } catch (err) { alert(`Error: ${err.message}`); }
      finally { ACTION_IN_FLIGHT = false; }
    }

    if (btn.classList.contains('claim-btn')) {
      ACTION_IN_FLIGHT = true;
      try {
        if (!confirm(`Mark item ID: ${id} as CLAIMED?`)) return;
        const res = await fetch(`/api/items/${id}/claim`, { method:'PUT' });
        if (!res.ok) throw new Error('Failed to claim item.');
        alert('Item marked as claimed.');
        refreshCurrentPage();
      } catch (err) { alert(`Error: ${err.message}`); }
      finally { ACTION_IN_FLIGHT = false; }
    }

    if (btn.classList.contains('edit-btn')) {
      openEditModal(id);
    }
  });

  list._delegated = true;
}

// ===== Edit modal =====
async function openEditModal(id) {
  hideModal(modalAdd);
  if (!id || Number.isNaN(Number(id))) return;
  try {
    const res = await fetch(`/api/items/${id}`);
    if (!res.ok) throw new Error('Could not fetch item details.');
    const item = await res.json();

    document.getElementById('edit-item-id').value        = item.id;
    document.getElementById('edit-item-name').value      = item.itemName ?? '';
    document.getElementById('edit-category').value       = item.category ?? 'Electronics';
    document.getElementById('edit-location').value       = item.location ?? '';
    document.getElementById('edit-description').value    = item.description ?? '';
    document.getElementById('edit-status').value         = item.itemStatus ?? 'Lost';

    showModal(modalEdit);
  } catch (err) {
    alert(`Error: ${err.message}`);
  }
}

async function handleEditFormSubmit(e) {
  e.preventDefault();
  const id = Number(document.getElementById('edit-item-id').value);
  if (!id || ACTION_IN_FLIGHT) return;

  ACTION_IN_FLIGHT = true;
  const body = {
    itemName:    document.getElementById('edit-item-name').value,
    category:    document.getElementById('edit-category').value,
    location:    document.getElementById('edit-location').value,
    description: document.getElementById('edit-description').value,
    itemStatus:  document.getElementById('edit-status').value
  };
  try {
    const res = await fetch(`/api/items/${id}`, {
      method:'PUT',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error('Failed to save changes.');
    alert('Changes saved successfully.');
    hideModal(modalEdit);
    refreshCurrentPage();
  } catch (err) { alert(`Error: ${err.message}`); }
  finally { ACTION_IN_FLIGHT = false; }
}

// ===== Add found modal =====
async function handleAddFoundSubmit(e) {
  e.preventDefault();
  if (ACTION_IN_FLIGHT) return;
  ACTION_IN_FLIGHT = true;

  const file = document.getElementById('add-image').files[0];
  const payload = {
    itemName:        document.getElementById('add-item-name').value,
    category:        document.getElementById('add-category').value,
    location:        document.getElementById('add-location').value,
    description:     document.getElementById('add-description').value,
    reporterContact: document.getElementById('add-contact').value || null,
    itemType:        'FOUND',
    itemStatus:      'Found',
    reportedByUserId: userid || null,
    dateReported:    document.getElementById('add-date').value || null
  };

  try {
    const res = await fetch('/api/items', {
      method:'POST',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Failed to add found item.');
    const created = await res.json();
    const newId = created.id;

    if (file && newId) {
      const fd = new FormData();
      fd.append('file', file);
      const up = await fetch(`/api/items/${newId}/image`, { method:'POST', body: fd });
      if (!up.ok) throw new Error('Item saved, but image upload failed.');
    }

    alert('Found item added successfully.');
    hideModal(modalAdd);
    showPage('found');
  } catch (err) {
    alert(`Error: ${err.message}`);
  } finally {
    ACTION_IN_FLIGHT = false;
  }
}

// === Image Lightbox (admin portal) ===
(function initAdminLightbox(){
  let lb = null;

  function open(src) {
    if (!lb) {
      lb = document.createElement('div');
      lb.className = 'lb'; // styled in CSS
      lb.innerHTML = `
        <div class="lb-content">
          <img src="" alt="Item image">
        </div>`;
      lb.addEventListener('click', () => lb.classList.remove('open'));
      document.body.appendChild(lb);

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') lb.classList.remove('open');
      });
    }
    lb.querySelector('img').src = src;
    lb.classList.add('open');
  }

  // Intercept clicks on image anchors only (not buttons)
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a.img-link');
    if (!link) return;
    e.preventDefault();
    open(link.getAttribute('href'));
  }, { passive:false });
})();

// ===== Helpers =====
function refreshCurrentPage() {
  const active = document.querySelector('.page-content:not(.hidden)');
  if (!active) return;
  const id = active.id.replace('page-','');
  showPage(id);
}
