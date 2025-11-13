const username = sessionStorage.getItem('username');
const userrole = sessionStorage.getItem('userrole');

if (!username || userrole === 'admin') {
  sessionStorage.clear();
  window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('welcome-message').textContent = `Welcome, ${username}!`;

  document.getElementById('nav-report').addEventListener('click', () => showPage('report'));
  document.getElementById('nav-lost').addEventListener('click', () => showPage('lost'));
  document.getElementById('nav-found').addEventListener('click', () => showPage('found'));
  document.getElementById('nav-claimed').addEventListener('click', () => showPage('claimed'));

  document.getElementById('report-form').addEventListener('submit', handleFormSubmit);

  document.getElementById('logout-button').addEventListener('click', () => {
    sessionStorage.clear();
    window.location.href = 'index.html';
  });

  document.querySelectorAll('.category-filter').forEach(filter => {
    filter.addEventListener('change', (event) => {
      const selectedCategory = event.target.value;
      const listId = event.target.dataset.listId;
      filterItemsByCategory(listId, selectedCategory);
    });
  });

  initStudentLightbox(); // enable lightbox
  showPage('report');    // default
});

function setActiveTab(tabId){
  document.querySelectorAll('.tabs .tab').forEach(b => b.classList.remove('active'));
  const el = document.getElementById(tabId);
  if (el) el.classList.add('active');
}

function showPage(pageId) {
  document.querySelectorAll('.page-content').forEach(page => page.classList.add('hidden'));
  document.getElementById(`page-${pageId}`).classList.remove('hidden');

  setActiveTab(
    pageId === 'report' ? 'nav-report' :
    pageId === 'lost'   ? 'nav-lost'   :
    pageId === 'found'  ? 'nav-found'  : 'nav-claimed'
  );

  if (pageId === 'lost')   fetchItems('/api/items/lost', 'lost-items-list', 'lost');
  if (pageId === 'found')  fetchItems('/api/items/found', 'found-items-list','found');
  if (pageId === 'claimed')fetchItems('/api/items/claimed','claimed-items-list','claimed');
}

async function fetchItems(url, listId, type) {
  try {
    const response = await fetch(url);
    const items = await response.json();

    const list = document.getElementById(listId);
    list.innerHTML = '';

    if (!Array.isArray(items) || items.length === 0) {
      list.innerHTML = '<p>No items to display.</p>';
      return;
    }

    items.sort((a,b) => a.id - b.id);
    items.forEach(item => {
      const card = `
        <div class="item-card ${type}" data-item-id="${item.id}" data-category="${item.category}">
          <h3>${item.itemName}</h3>
          ${item.imagePath ? `<a href="/api/items/images/${item.imagePath}" class="img-link"><img src="/api/items/images/${item.imagePath}" class="item-image" alt="${item.itemName}"></a>` : ''}
          <p><strong>Description:</strong> ${item.description ?? ''}</p>
          <p><strong>Location:</strong> ${item.location ?? ''}</p>
          <p><strong>Category:</strong> ${item.category ?? ''}</p>
          <p><strong>Date Reported:</strong> ${item.dateReported ?? ''}</p>
          <p><strong>Status:</strong> ${item.itemStatus ?? ''}</p>
        </div>`;
      list.insertAdjacentHTML('beforeend', card);
    });

    const filterId = listId.replace('-items-list', '-category-filter');
    document.getElementById(filterId).value = 'All';
  } catch (error) {
    console.error(`Error fetching ${type} items:`, error);
  }
}

function filterItemsByCategory(listId, category) {
  const list = document.getElementById(listId);
  const items = list.querySelectorAll('.item-card');

  items.forEach(item => {
    const itemCategory = item.dataset.category;
    item.style.display = (category === 'All' || itemCategory === category) ? 'block' : 'none';
  });
}

async function handleFormSubmit(event) {
  event.preventDefault();

  const itemType = document.getElementById('item-type').value; // LOST / FOUND
  const itemImageFile = document.getElementById('item-image').files[0];
  const loggedInUserId = Number(sessionStorage.getItem('userid') || 0);
  const dateLostVal = document.getElementById('date-lost').value || null;

  const itemData = {
    itemName:        document.getElementById('item-name').value,
    category:        document.getElementById('category').value,
    location:        document.getElementById('location').value,
    description:     document.getElementById('description').value,
    reporterContact: document.getElementById('contact').value,
    itemType:        itemType,                             // LOST or FOUND
    itemStatus:      itemType === 'LOST' ? 'Lost' : 'Found',
    reportedByUserId: loggedInUserId || null,
    dateReported:    dateLostVal
  };

  try {
    const textResponse = await fetch('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemData)
    });
    if (!textResponse.ok) throw new Error('Failed to submit item.');

    const created = await textResponse.json();
    const newId = created.id;

    if (itemImageFile && newId) {
      const formData = new FormData();
      formData.append('file', itemImageFile);
      const imageResponse = await fetch(`/api/items/${newId}/image`, {
        method: 'POST',
        body: formData
      });
      if (!imageResponse.ok) throw new Error(await imageResponse.text() || 'Image upload failed.');
    }

    alert('Item reported successfully!');
    document.getElementById('report-form').reset();
    if (itemType === 'LOST') showPage('lost'); else showPage('found');
  } catch (error) {
    console.error('Error submitting form:', error);
    alert(`Error: ${error.message}`);
  }
}

// === Student image lightbox ===
function initStudentLightbox(){
  let lb = null;

  function openLightbox(src) {
    if (!lb) {
      lb = document.createElement('div');
      lb.className = 'lb';
      lb.innerHTML = `
        <div class="lb-content">
          <img src="" alt="Item image">
        </div>`;
      lb.addEventListener('click', () => lb.classList.remove('open'));
      document.body.appendChild(lb);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lb.classList.remove('open'); });
    }
    lb.querySelector('img').src = src;
    lb.classList.add('open');
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a.img-link');
    if (link) {
      e.preventDefault();
      openLightbox(link.getAttribute('href'));
    }
  }, { passive:false });
}
