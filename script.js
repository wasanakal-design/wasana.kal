document.addEventListener('DOMContentLoaded', () => {
  // ตรวจสอบว่าอยู่หน้าไหนจาก Element ประจำหน้านั้นๆ
  if (document.getElementById('product-list')) {
    initProductPage();
  }
  if (document.getElementById('orderForm')) {
    initOrderPage();
  }
  if (document.querySelector('#ordersTable tbody')) {
    initAdminPage();
  }
});

// ==========================================
// 1. หน้าสินค้า (product.html)
// ==========================================
async function initProductPage() {
  const filterBar = document.getElementById('filter-bar');
  const productList = document.getElementById('product-list');
  const moods = ['ทั้งหมด', 'Fresh', 'Sweet', 'Confident', 'Romance'];
  let allProducts = [];

  // อ่านค่า ?mood=xxx จาก URL
  const urlParams = new URLSearchParams(window.location.search);
  const initialMoodParam = urlParams.get('mood');
  let activeMood = 'ทั้งหมด';

  if (initialMoodParam) {
    const matchedMood = moods.find(
      (m) => m.toLowerCase() === initialMoodParam.trim().toLowerCase()
    );
    if (matchedMood) {
      activeMood = matchedMood;
    }
  }

  // สร้างปุ่มกรองใน #filter-bar
  function renderFilterButtons() {
    if (!filterBar) return;
    filterBar.innerHTML = '';

    moods.forEach((mood) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = mood;
      btn.className = mood === activeMood ? 'filter-btn active' : 'filter-btn';
      btn.dataset.mood = mood;

      btn.addEventListener('click', () => {
        activeMood = mood;
        renderFilterButtons();
        renderProducts();
      });

      filterBar.appendChild(btn);
    });
  }

  // แสดงการ์ดสินค้าใน #product-list
  function renderProducts() {
    productList.innerHTML = '';

    const filtered =
      activeMood === 'ทั้งหมด'
        ? allProducts
        : allProducts.filter((p) => {
            const productMood = (p.mood || p.name || '').toLowerCase();
            return productMood.includes(activeMood.toLowerCase());
          });

    if (filtered.length === 0) {
      productList.innerHTML = '<p class="empty-msg">ไม่พบสินค้าในหมวดหมู่นี้</p>';
      return;
    }

    filtered.forEach((product) => {
      const name = product.name || '';
      const size = product.size || '';
      const price = product.price !== undefined ? product.price : 0;
      const image = product.image || '';

      // รวมชื่อและไซส์สำหรับส่งไปหน้า order.html
      const fullItemName =
        size && !name.includes(size) ? `${name} ${size}`.trim() : name.trim();
      const orderUrl = `order.html?item=${encodeURIComponent(fullItemName)}&price=${encodeURIComponent(price)}`;

      const card = document.createElement('div');
      card.className = 'product-card';
      card.innerHTML = `
        <img src="${escapeHtml(image)}" alt="${escapeHtml(name)}" class="product-img">
        <div class="product-info">
          <h3 class="product-name">${escapeHtml(name)}</h3>
          ${size ? `<p class="product-size">${escapeHtml(size)}</p>` : ''}
          <p class="product-price">${escapeHtml(String(price))} บาท</p>
          <a href="${orderUrl}" class="order-btn">สั่งซื้อ</a>
        </div>
      `;
      productList.appendChild(card);
    });
  }

  renderFilterButtons();

  try {
    // โหลดจาก products.json (มี fallback เผื่อชื่อไฟล์เป็น product.json)
    let response = await fetch('products.json');
    if (!response.ok) {
      response = await fetch('product.json');
    }
    if (!response.ok) {
      throw new Error('ไม่สามารถโหลดไฟล์ JSON ได้');
    }

    const data = await response.json();
    allProducts = Array.isArray(data) ? data : data.products || [];
    renderProducts();
  } catch (error) {
    console.error('Error loading products:', error);
    productList.innerHTML =
      '<p class="error-msg">ไม่สามารถโหลดรายการสินค้าได้ กรุณาลองใหม่อีกครั้ง</p>';
  }
}

// ==========================================
// 2. หน้าสั่งซื้อ (order.html)
// ==========================================
function initOrderPage() {
  const orderForm = document.getElementById('orderForm');
  const itemsInput = document.getElementById('items');
  const totalInput = document.getElementById('total');

  // อ่านค่า item และ price จาก URL parameter แล้วเติมลงฟอร์มทันที
  const urlParams = new URLSearchParams(window.location.search);
  const itemParam = urlParams.get('item');
  const priceParam = urlParams.get('price');

  if (itemsInput && itemParam !== null) {
    itemsInput.value = itemParam;
  }
  if (totalInput && priceParam !== null) {
    totalInput.value = priceParam;
  }

  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const submitBtn = orderForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
    }

    const payload = {
      customerName: document.getElementById('customerName')?.value.trim() || '',
      contact: document.getElementById('contact')?.value.trim() || '',
      items: document.getElementById('items')?.value.trim() || '',
      total: document.getElementById('total')?.value.trim() || '',
      note: document.getElementById('note')?.value.trim() || ''
    };

    fetch('https://script.google.com/macros/s/AKfycbw5k0g9x8-qWJbdquVWLj5VT95-Dvn5ZgeTM0FoLhOJCfjchpbA55txpcpCeeuNN9_qaw/exec', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
      .then(() => {
        window.location.href = 'thankyou.html';
      })
      .catch((error) => {
        console.error(error);
        alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
        if (submitBtn) {
          submitBtn.disabled = false;
        }
      });
  });
}

// ==========================================
// 3. หน้าแอดมิน (admin.html)
// ==========================================
async function initAdminPage() {
  const tbody = document.querySelector('#ordersTable tbody');
  const pubHtmlUrl =
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vSDnu0FxWeorncBlADoKFmaEF6PZrUpdh1M73pw4reLHZnrH9U43EGRLhxioYNUQlJQbn4OTXF6L4g5/pubhtml?gid=0&single=true';

  // แปลงลิงก์ pubhtml เป็นลิงก์ CSV ของ Google Sheets โดยอัตโนมัติ
  const csvUrl = pubHtmlUrl.replace('/pubhtml', '/pub') + '&output=csv';

  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">กำลังโหลดข้อมูล...</td></tr>';

  try {
    const response = await fetch(csvUrl);
    if (!response.ok) {
      throw new Error('ไม่สามารถดึงข้อมูลจาก Google Sheets ได้');
    }

    const csvText = await response.text();
    const rows = parseCSV(csvText);

    // ตัดแถวหัวตาราง (index 0) และกรองแถวว่างออก
    const dataRows = rows
      .slice(1)
      .filter((row) => row.some((cell) => cell.trim() !== ''));

    // เรียงจากรายการล่าสุดขึ้นก่อน
    dataRows.reverse();

    if (dataRows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">ยังไม่มีรายการสั่งซื้อ</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    dataRows.forEach((row) => {
      const tr = document.createElement('tr');
      // คอลัมน์: วันเวลา, ชื่อลูกค้า, เบอร์โทร/Line, รายการสินค้า, จำนวนเงินรวม, หมายเหตุ
      for (let i = 0; i < 6; i++) {
        const td = document.createElement('td');
        td.textContent = row[i] || '';
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });
  } catch (error) {
    console.error('Error loading admin orders:', error);
    tbody.innerHTML =
      '<tr><td colspan="6" style="text-align:center;">เกิดข้อผิดพลาดในการโหลดข้อมูล</td></tr>';
  }
}

// ฟังก์ชัน Parse CSV ด้วยตัวเอง (รองรับเครื่องหมายคำพูด "..." และลูกน้ำในข้อความ)
function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i++; // ข้ามเครื่องหมายคำพูดคู่ที่ escape ไว้
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentCell.trim());
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentCell.trim());
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
  }

  // เก็บข้อมูลเซลล์และแถวสุดท้าย
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }

  return rows;
}

// ป้องกัน XSS เวลาแสดงผล HTML
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
