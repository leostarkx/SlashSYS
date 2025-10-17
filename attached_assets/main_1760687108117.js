// main.js - نسخة مُنظفة ومُحسّنة
// ---------------------------------
// ملاحظة: لو أردت تضمين خط Amiri مضمّنًا داخل الملف (بدون إنترنت)، ضع سلسلة Base64 لملف Amiri-Regular.ttf
// في المتغير AMIRI_FONT_BASE64 أدناه. حالياً افتراضي: null -> يستخدم نافذة الطباعة كبديل.
const AMIRI_FONT_BASE64 = null; // مثال: "AAEAA..." أو null

// بيانات التطبيق
let products = [];
let transactions = [];
let weeklyProfit = [];
let damagedItems = [];
let bundles = []; // البكجات والعروض

// بيانات افتراضية
function getDefaultData() {
  return {
    products: [
      { name: "شاي أزرق - عبوة صغيرة", qty: 120, costPrice: 4000, salePrice: 5000, img: "https://via.placeholder.com/150", status: "بالمخزن", minAlert: 50 },
      { name: "قهوة عربية - 250غ", qty: 80, costPrice: 5500, salePrice: 7000, img: "https://via.placeholder.com/150", status: "بالمخزن", minAlert: 50 },
      { name: "تمر هندي - عبوة 500غ", qty: 60, costPrice: 2000, salePrice: 3000, img: "https://via.placeholder.com/150", status: "بالمخزن", minAlert: 50 }
    ],
    transactions: [],
    weeklyProfit: [],
    damagedItems: []
  };
}

// تحميل بيانات من localStorage أو افتراضي
(function loadData() {
  const saved = localStorage.getItem('slashData');
  if (saved) {
    try {
      const data = JSON.parse(saved);
      products = data.products || [];
      transactions = data.transactions || [];
      weeklyProfit = data.weeklyProfit || [];
      damagedItems = data.damagedItems || [];
      bundles = data.bundles || [];
    } catch (err) {
      console.error('خطأ في قراءة البيانات:', err);
      const def = getDefaultData();
      products = def.products;
      transactions = def.transactions;
      weeklyProfit = def.weeklyProfit;
      damagedItems = def.damagedItems;
    }
  } else {
    const def = getDefaultData();
    products = def.products;
    transactions = def.transactions;
    weeklyProfit = def.weeklyProfit;
    damagedItems = def.damagedItems;
  }
})();

// ------------------ مساعدات الواجهة ------------------
function showAlert(msg, type = "success") {
  let alertBox = document.getElementById('alertBox');
  if (!alertBox) {
    alertBox = document.createElement('div');
    alertBox.id = 'alertBox';
    document.body.prepend(alertBox);
  }
  alertBox.textContent = msg;
  alertBox.className = type === "error" ? "alert-error" : "alert-success";
  alertBox.style.display = "block";
  setTimeout(() => { alertBox.style.display = "none"; }, 3000);
}

// ------------------ حساب الربح لكل قطعة في المودال ------------------
function calculateProfitPerUnit() {
  const costPrice = parseFloat(document.getElementById('productCostPrice')?.value) || 0;
  const salePrice = parseFloat(document.getElementById('productSalePrice')?.value) || 0;
  const profit = salePrice - costPrice;
  const profitEl = document.getElementById('profitPerUnit');
  if (!profitEl) return;
  profitEl.textContent = `${profit.toFixed(2)} د.ع`;
  if (profit >= 0) {
    profitEl.className = 'w-full border rounded px-3 py-2 bg-green-50 font-bold';
    profitEl.style.color = '#059669';
  } else {
    profitEl.className = 'w-full border rounded px-3 py-2 bg-red-50 font-bold';
    profitEl.style.color = '#dc2626';
  }
}

// ------------------ عرض المنتجات ------------------
function renderProducts() {
  function updateInventoryTotal() {
  const { total } = calculateInventoryCost();
  const el = document.getElementById('inventoryTotal');
  if (el) el.textContent = `💰 إجمالي تكلفة المخزون: ${total.toLocaleString()} د.ع`;
}

  const grid = document.getElementById('productsGrid');
  const count = document.getElementById('productCount');
  const searchInput = document.getElementById('searchInput');
  const search = searchInput ? searchInput.value.trim().toLowerCase() : "";
  if (!grid) return;
  grid.innerHTML = ''
  updateInventoryTotal();

  const filtered = products.filter(p => p.name.replace(/\s/g,'').toLowerCase().includes((search||'').replace(/\s/g,'')));

  filtered.forEach((p, i) => {
    const profit = (p.salePrice || 0) - (p.costPrice || 0);
    const profitClass = profit >= 0 ? 'text-green-600' : 'text-red-600';
    const idx = products.indexOf(p);

    const div = document.createElement('div');
    div.className = "p-4 rounded shadow flex flex-col gap-2 bg-white";
    div.innerHTML = `
      <img src="${p.img || 'https://via.placeholder.com/150'}" alt="${p.name}" class="product-img mb-2">
      <h3 class="font-bold text-lg">${p.name}</h3>
      <p>الكمية: <span class="font-semibold">${p.qty}</span></p>
      <p>السعر الأصلي: <span class="font-semibold">${p.costPrice || 0} د.ع</span></p>
      <p>إجمالي السعر الأصلي: <span class="font-semibold">${(p.costPrice * p.qty).toLocaleString()} د.ع</span></p>
      <p>سعر البيع: <span class="font-semibold">${p.salePrice || 0} د.ع</span></p>
      <p>الربح للقطعة: <span class="font-bold ${profitClass}">${profit.toFixed(2)} د.ع</span></p>
      <p>الحالة: <span class="font-semibold">${p.status}</span></p>
      <div class="flex gap-2 mt-2 flex-wrap">
        <button onclick="editProduct(${idx})" class="bg-blue-700 text-white px-2 py-1 rounded text-sm">تعديل</button>
        <button onclick="deleteProduct(${idx})" class="bg-red-600 text-white px-2 py-1 rounded text-sm">حذف</button>
        <button onclick="addDamaged(${idx})" class="bg-yellow-600 text-white px-2 py-1 rounded text-sm">إضافة قطعة تالفة</button>
      </div>
    `;
    grid.appendChild(div);
  });

  if (count) count.textContent = `عدد البضائع: ${filtered.length}`;
  showLowStock(filtered);
}

// تنبيه المخزون المنخفض
function showLowStock(list) {
  const alert = document.getElementById('lowStockAlert');
  if (!alert) return;
  const low = list.filter(p => p.qty <= (p.minAlert || 50));
  if (low.length) {
    alert.className = "p-3 rounded mb-4 alert-error";
    alert.innerHTML = `⚠️ هناك بضائع منخفضة المخزون:<br>${low.map(p => `${p.name} (${p.qty})`).join("، ")}`;
    alert.classList.remove('hidden');
  } else {
    alert.classList.add('hidden');
  }
}

// حدث البحث وربط الواجهة
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('searchInput');
  if (searchInput) searchInput.addEventListener('input', renderProducts);

  renderProducts();
  renderTransactions();
  renderProfit();
  renderDamagedStats();
  renderSalesStats();
  renderBundles();
});

// ------------------ مودال إضافة/تعديل بضاعة ------------------
function openAddModal() {
  const modal = document.getElementById('modal');
  if (!modal) return;
  document.getElementById('modalTitle').textContent = 'إضافة بضاعة جديدة';
  document.getElementById('productForm').reset();
  document.getElementById('editIndex').value = '';
  document.getElementById('productStatus').value = "بالمخزن";
  document.getElementById('productMinAlert').value = 50;
  const imgPreview = document.getElementById('imgPreview');
  if (imgPreview) imgPreview.classList.add('hidden');
  calculateProfitPerUnit();
  modal.classList.remove('hidden');
}
function closeModal() {
  const modal = document.getElementById('modal');
  if (!modal) return;
  modal.classList.add('hidden');
}

function saveProduct(e) {
  e.preventDefault();
  const name = document.getElementById('productName').value.trim();
  const qty = parseInt(document.getElementById('productQty').value, 10);
  const costPrice = parseFloat(document.getElementById('productCostPrice').value);
  const salePrice = parseFloat(document.getElementById('productSalePrice').value);
  const img = document.getElementById('productImg').value.trim();
  const status = document.getElementById('productStatus').value;
  const minAlert = parseInt(document.getElementById('productMinAlert').value, 10) || 50;
  const idx = document.getElementById('editIndex').value;

  if (!name || isNaN(qty) || qty < 0 || isNaN(costPrice) || isNaN(salePrice) || costPrice < 0 || salePrice < 0) {
    showAlert("يرجى إدخال بيانات صحيحة!", "error");
    return;
  }

  const product = { name, qty, costPrice, salePrice, img: img || 'https://via.placeholder.com/150', status, minAlert };

  if (idx === '' || idx === null) {
    products.push(product);
    showAlert("تم إضافة البضاعة بنجاح!");
  } else {
    products[parseInt(idx,10)] = product;
    showAlert("تم تعديل البضاعة بنجاح!");
  }

  closeModal();
  renderProducts();
  saveToLocal();
}

// تعديل بضاعة
function editProduct(i) {
  const p = products[i];
  if (!p) return;
  document.getElementById('productName').value = p.name;
  document.getElementById('productQty').value = p.qty;
  document.getElementById('productCostPrice').value = p.costPrice || 0;
  document.getElementById('productSalePrice').value = p.salePrice || 0;
  document.getElementById('productImg').value = p.img;
  document.getElementById('productStatus').value = p.status || "بالمخزن";
  document.getElementById('editIndex').value = i;
  document.getElementById('productMinAlert').value = p.minAlert || 50;
  document.getElementById('modalTitle').textContent = 'تعديل البضاعة';
  document.getElementById('modal').classList.remove('hidden');
  previewImage();
  calculateProfitPerUnit();
}

// حذف بضاعة
function deleteProduct(i) {
  if (!confirm('هل أنت متأكد من حذف البضاعة؟')) return;
  products.splice(i,1);
  renderProducts();
  saveToLocal();
  showAlert("تم حذف البضاعة بنجاح!");
}

// رفع صورة من الجهاز
function handleProductImgFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    document.getElementById('productImg').value = e.target.result;
    previewImage();
  };
  reader.readAsDataURL(file);
}

// معاينة الصورة
function previewImage() {
  const url = document.getElementById('productImg')?.value;
  const img = document.getElementById('imgPreview');
  if (!img) return;
  if (!url || url.trim() === '') {
    img.classList.add('hidden');
    img.src = '';
    return;
  }
  img.src = url;
  img.classList.remove('hidden');
}

// ------------------ سجل المعاملات ------------------
function renderTransactions() {
  const tbody = document.querySelector('#transactionsTable tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  transactions.forEach((t,i) => {
    const tr = document.createElement('tr');
    const profitClass = (t.profit || 0) >= 0 ? 'text-green-600' : 'text-red-600';
    tr.innerHTML = `
      <td class="p-2">${t.date}</td>
      <td class="p-2">${t.type || 'بيع'}</td>
      <td class="p-2">${t.product}</td>
      <td class="p-2">${t.qty}</td>
      <td class="p-2">${t.price || t.totalPrice || 0} د.ع</td>
      <td class="p-2 font-bold ${profitClass}">${t.profit || 0} د.ع</td>
      <td class="p-2">${t.discount || 0}</td>
      <td class="p-2">${t.gift || ""}</td>
      <td class="p-2">${t.giftQty || ""}</td>
      <td class="p-2">
        ${(t.type === "بيع" || !t.type) ? `<button onclick="openReturnModal(${i})" class="bg-yellow-600 text-white px-2 py-1 rounded text-sm">استرجاع</button>` : ""}
        <button onclick="deleteTransaction(${i})" class="bg-red-600 text-white px-2 py-1 rounded text-sm">حذف</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function deleteTransaction(index) {
  if (!confirm('هل أنت متأكد من حذف هذا الطلب؟')) return;
  transactions.splice(index,1);
  renderTransactions();
  saveToLocal();
  showAlert("تم حذف الطلب!");
}

// ------------------ استرجاع مبيعات ------------------
function openReturnModal(index) {
  const t = transactions[index];
  if (!t) return;
  document.getElementById('returnIndex').value = index;
  document.getElementById('returnQty').value = t.qty;
  document.getElementById('returnQty').max = t.qty;
  document.getElementById('returnModal').classList.remove('hidden');
}
function closeReturnModal() { document.getElementById('returnModal').classList.add('hidden'); }

function confirmReturnSale(e) {
  e.preventDefault();
  const index = parseInt(document.getElementById('returnIndex').value,10);
  const qtyToReturn = parseInt(document.getElementById('returnQty').value,10);
  const t = transactions[index];
  if (!t || isNaN(qtyToReturn) || qtyToReturn < 1 || qtyToReturn > t.qty) {
    showAlert("كمية غير صحيحة!", "error");
    return;
  }

  const prod = products.find(p => p.name === t.product);
  if (prod) prod.qty += qtyToReturn;

  const damagedQty = prompt("كم عدد القطع التالفة من الكمية المسترجعة؟", "0");
  const damaged = Math.min(qtyToReturn, Math.max(0, parseInt(damagedQty) || 0));
  if (prod && damaged > 0) {
    prod.qty -= damaged;
    damagedItems.push({ name: prod.name, qty: damaged, date: new Date().toISOString().slice(0,10) });
  }

  // تعديل الربح الأسبوعي
  if (t.profit) {
    const profitPerUnit = (t.profit || 0) / t.qty;
    const weekStr = getCurrentWeek();
    const week = weeklyProfit.find(w => w.week === weekStr);
    if (week) week.profit -= Math.round(profitPerUnit * qtyToReturn);
  }

  if (qtyToReturn === t.qty) {
    transactions.splice(index,1);
  } else {
    const profitPerUnit = (t.profit || 0) / t.qty;
    const pricePerUnit = (t.price || t.totalPrice || 0) / t.qty;
    t.qty -= qtyToReturn;
    t.price = Math.round(pricePerUnit * t.qty);
    t.totalPrice = t.price;
    t.profit = Math.round(profitPerUnit * t.qty);
  }

  closeReturnModal();
  renderProducts();
  renderTransactions();
  renderProfit();
  renderDamagedStats();
  saveToLocal();
  showAlert('تم الاسترجاع بنجاح! وتم تسجيل القطع التالفة.');
}

// ------------------ قطع تالفة ------------------
function addDamaged(i) {
  const prod = products[i];
  if (!prod) return;
  const maxQty = prod.qty;
  const damagedQty = prompt(`كم عدد القطع التالفة من "${prod.name}"؟ (المتوفر: ${maxQty})`, "1");
  const damaged = Math.min(maxQty, Math.max(0, parseInt(damagedQty) || 0));
  if (isNaN(damaged) || damaged < 1) {
    showAlert("كمية غير صحيحة!", "error"); return;
  }
  prod.qty -= damaged;
  damagedItems.push({ name: prod.name, qty: damaged, date: new Date().toISOString().slice(0,10) });
  renderProducts(); renderDamagedStats(); saveToLocal();
  showAlert("تم تسجيل القطع التالفة وحذفها من المخزون!");
}

function renderDamagedStats() {
  const container = document.getElementById('damagedStats'); if (!container) return;
  let filtered = damagedItems.slice();
  const name = document.getElementById('damagedSearchName')?.value?.trim();
  const date = document.getElementById('damagedSearchDate')?.value;
  if (name) filtered = filtered.filter(item => item.name.includes(name));
  if (date) filtered = filtered.filter(item => item.date === date);
  if (filtered.length === 0) { container.innerHTML = "<p class='text-center text-gray-500 mt-4'>لا توجد قطع تالفة مسجلة.</p>"; return; }

  let html = `<div class="overflow-x-auto"><table class="w-full text-center mt-3"><thead class="bg-gray-200">
    <tr><th class="p-2">اسم البضاعة</th><th class="p-2">الكمية التالفة</th><th class="p-2">تاريخ الإضافة</th><th class="p-2">إجراءات</th></tr>
  </thead><tbody>`;

  filtered.forEach((item, idx) => {
    html += `<tr class="border-b hover:bg-gray-50">
      <td class="p-2">${item.name}</td>
      <td class="p-2 font-semibold">${item.qty}</td>
      <td class="p-2">${item.date}</td>
      <td class="p-2">
        <button onclick="editDamaged(${idx})" class="bg-blue-700 text-white px-2 py-1 rounded text-sm">تعديل</button>
        <button onclick="deleteDamaged(${idx})" class="bg-red-600 text-white px-2 py-1 rounded text-sm">حذف</button>
      </td>
    </tr>`;
  });

  html += "</tbody></table></div>";
  container.innerHTML = html;
}

function deleteDamaged(idx) { if (!confirm("هل تريد حذف هذا السجل؟")) return; damagedItems.splice(idx,1); renderDamagedStats(); saveToLocal(); showAlert("تم حذف السجل!"); }
function editDamaged(idx) { const item = damagedItems[idx]; if (!item) return; const newQty = prompt("تعديل الكمية التالفة:", item.qty); if (newQty && !isNaN(newQty) && newQty > 0) { item.qty = parseInt(newQty,10); renderDamagedStats(); saveToLocal(); showAlert("تم تعديل السجل بنجاح!"); } }

// ------------------ إحصائيات مبيعات ------------------
function renderSalesStats() {
  const month = document.getElementById('salesMonthStat')?.value;
  const day = document.getElementById('salesDayStat')?.value;
  let filtered = transactions.filter(t => t.type === "بيع" || !t.type);
  if (month) filtered = filtered.filter(t => t.date.startsWith(month));
  if (day) filtered = filtered.filter(t => t.date === day);
  const stats = {};
  filtered.forEach(t => { stats[t.product] = (stats[t.product] || 0) + t.qty; });
  const container = document.getElementById('salesStats'); if (!container) return;
  if (Object.keys(stats).length === 0) { container.innerHTML = "<p class='text-center text-gray-500 mt-4'>لا توجد مبيعات في الفترة المختارة.</p>"; return; }
  const sortedStats = Object.entries(stats).sort((a,b)=>b[1]-a[1]);
  let html = `<div class="overflow-x-auto"><table class="w-full text-center mt-3"><thead class="bg-gray-200">
    <tr><th class="p-2">الترتيب</th><th class="p-2">اسم البضاعة</th><th class="p-2">الكمية المباعة</th></tr>
  </thead><tbody>`;
  sortedStats.forEach(([name,qty],index)=> {
    html += `<tr class="border-b hover:bg-gray-50"><td class="p-2 font-bold">${index+1}</td><td class="p-2">${name}</td><td class="p-2 font-semibold text-green-600">${qty}</td></tr>`;
  });
  html += "</tbody></table></div>";
  container.innerHTML = html;
}

// ------------------ تصدير PDF (مساعد متكامل يدعم Amiri أو fallback لطباعة النافذة) ------------------

// دالة مساعدة: محاولة استخدام jsPDF مع خط Amiri إذا وُفّر Base64
function tryJsPdfWithAmiri(title, headers, rows, filename) {
  if (!window.jspdf) return false;
  if (!AMIRI_FONT_BASE64) return false;

  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });

    // تسجيل الخط العربي المضمّن
    doc.addFileToVFS("Amiri-Regular.ttf", AMIRI_FONT_BASE64);
    doc.addFont("Amiri-Regular.ttf", "Amiri", "normal");
    doc.setFont("Amiri");
    doc.setFontSize(16);
    doc.text(title, 200, 20, { align: "right", lang: "ar" });
    doc.setFontSize(12);

    let y = 35;
    // وضع رؤوس الأعمدة من اليمين إلى اليسار
    let xPositions = headers.map((h, idx) => 200 - (idx * 50)); // تقريبية لتوزيع الأعمدة
    headers.forEach((h, idx) => {
      doc.text(h, xPositions[idx] || 60, y, { align: "right", lang: "ar" });
    });
    y += 8;

    rows.forEach(r => {
      r.forEach((cell, ci) => {
        doc.text(String(cell || ''), xPositions[ci] || 60, y, { align: "right", lang: "ar" });
      });
      y += 8;
      if (y > 270) { doc.addPage(); y = 20; }
    });

    doc.save(filename);
    return true;
  } catch (err) {
    console.error('jsPDF Amiri error:', err);
    return false;
  }
}

// دالة بديلة: فتح نافذة HTML مهيئة بالعربية ثم طباعة (تعمل جيداً وتنتج PDF عربي عبر المتصفح)
function printHtmlAsPdf(title, headers, rows, filename) {
  const win = window.open('', '_blank', 'noopener');
  if (!win) { showAlert('تعذر فتح نافذة الطباعة. تحقق من إعدادات المتصفح.', 'error'); return; }

  // HTML المُنشأ (RTL) ؛ نستدعي خط Amiri من Google Fonts هنا — إن لم ترغب بإنترنت، تجاهل السطر أو استبدله بخط محلي.
  const html = `
  <!doctype html>
  <html lang="ar" dir="rtl">
    <head>
      <meta charset="utf-8"/>
      <title>${title}</title>
      <link href="https://fonts.googleapis.com/css2?family=Amiri&display=swap" rel="stylesheet">
      <style>
        body { font-family: 'Amiri', serif; padding: 20px; direction: rtl; }
        h1 { text-align: center; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #444; padding: 6px 8px; text-align: right; font-size: 14px; }
        thead { background: #f3e9d2; }
      </style>
    </head>
    <body>
      <h1>${title}</h1>
      <table>
        <thead>
          <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${rows.map(r => `<tr>${r.map(c => `<td>${String(c||'')}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
      <script>
        setTimeout(() => { window.print(); }, 300);
      </script>
    </body>
  </html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

// دوال التصدير المعروفة (تستخدم مساعد Amiri أو fallback لطباعة النافذة)
function exportSalesStatsPDF() {
  const container = document.getElementById('salesStats');
  if (!container || !container.querySelector('table')) {
    showAlert("لا توجد بيانات إحصائية حالياً!", "error");
    return;
  }

  // استخراج البيانات من DOM
  const rows = Array.from(container.querySelectorAll('table tbody tr')).map(tr => {
    return Array.from(tr.querySelectorAll('td')).map(td => td.textContent.trim());
  });

  const headers = ['الترتيب', 'اسم البضاعة', 'الكمية المباعة'];

  if (tryJsPdfWithAmiri('إحصائيات أكثر القطع مبيعًا', headers, rows, 'إحصائيات_المبيعات.pdf')) return;
  // fallback
  printHtmlAsPdf('إحصائيات أكثر القطع مبيعًا', headers, rows, 'إحصائيات_المبيعات.pdf');
  showAlert("تم فتح نافذة الطباعة (لحفظ PDF).");
}

function exportDamagedPDF() {
  const container = document.getElementById('damagedStats');
  if (!container || !container.querySelector('table')) {
    showAlert("لا توجد بيانات حالياً!", "error");
    return;
  }

  const rows = Array.from(container.querySelectorAll('table tbody tr')).map(tr => {
    return Array.from(tr.querySelectorAll('td')).map(td => td.textContent.trim());
  });

  const headers = ['اسم البضاعة', 'الكمية التالفة', 'تاريخ الإضافة'];

  if (tryJsPdfWithAmiri('إحصائيات القطع التالفة', headers, rows, 'إحصائيات_القطع_التالفة.pdf')) return;
  printHtmlAsPdf('إحصائيات القطع التالفة', headers, rows, 'إحصائيات_القطع_التالفة.pdf');
  showAlert("تم فتح نافذة الطباعة (لحفظ PDF).");
}

// ------------------ الربح الأسبوعي ------------------
function renderProfit() {
  const tbody = document.querySelector('#profitTable tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  weeklyProfit.forEach((w,i) => {
    const profitClass = w.profit >= 0 ? 'text-green-600' : 'text-red-600';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="p-2">${w.week}</td>
      <td class="p-2 font-bold ${profitClass}">${w.profit} د.ع</td>
      <td class="p-2">
        <button onclick="deleteProfit(${i})" class="bg-red-600 text-white px-2 py-1 rounded text-sm">حذف</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}
function deleteProfit(index) { if (!confirm('هل أنت متأكد من حذف هذا الأسبوع؟')) return; weeklyProfit.splice(index,1); renderProfit(); saveToLocal(); showAlert("تم حذف الأسبوع!"); }
function clearProfit() { if (!confirm('هل أنت متأكد من تصفية سجل الربح الأسبوعي بالكامل؟')) return; weeklyProfit = []; renderProfit(); saveToLocal(); showAlert("تم تصفية سجل الربح!"); }

// ------------------ مبيعات اليوم (مودال) ------------------
function openSaleModal() {
  const saleItems = document.getElementById('saleItems'); if (!saleItems) return;
  saleItems.innerHTML = ''; addSaleItem();
  document.getElementById('saleModal').classList.remove('hidden');
}
function closeSaleModal() { document.getElementById('saleModal').classList.add('hidden'); }

function addSaleItem() {
  const saleItems = document.getElementById('saleItems'); if (!saleItems) return;
  const idx = saleItems.children.length;
  const div = document.createElement('div');
  div.className = "mb-3 border-b pb-2";
  div.innerHTML = `
    <label class="block mb-1 font-semibold">اختر المنتج:</label>
    <select id="saleProduct${idx}" required class="border rounded px-2 py-1 mb-1 w-full" onchange="autoFillSalePrice(${idx})">
      ${products.map((p,i)=>`<option value="${i}">${p.name} - متوفر: ${p.qty}</option>`).join('')}
    </select>
    <input type="number" id="saleQty${idx}" placeholder="الكمية" min="1" required class="border rounded px-2 py-1 mb-1 w-full" />
    <input type="number" id="salePrice${idx}" placeholder="سعر القطعة (سعر البيع)" min="0" step="0.01" required class="border rounded px-2 py-1 mb-1 w-full" />
    <input type="number" id="saleDiscount${idx}" placeholder="خصم (د.ع)" min="0" value="0" class="border rounded px-2 py-1 mb-1 w-full" />
    <label class="block mb-1 text-sm">هدية (اختياري):</label>
    <select id="saleGiftProduct${idx}" class="border rounded px-2 py-1 mb-1 w-full">
      <option value="">بدون هدية</option>
      ${products.map((p,i)=>`<option value="${i}">${p.name}</option>`).join('')}
    </select>
    <input type="number" id="saleGiftQty${idx}" placeholder="كمية الهدية" min="0" value="0" class="border rounded px-2 py-1 mb-1 w-full" />
    <button type="button" onclick="this.parentElement.remove()" class="bg-red-600 text-white px-2 py-1 rounded mt-1">حذف المنتج</button>
  `;
  saleItems.appendChild(div);
  autoFillSalePrice(idx);
}

function autoFillSalePrice(idx) {
  const select = document.getElementById(`saleProduct${idx}`);
  const priceInput = document.getElementById(`salePrice${idx}`);
  if (select && priceInput) {
    const prod = products[parseInt(select.value,10)];
    priceInput.value = prod ? prod.salePrice : '';
  }
}

function saveSale(e) {
  e.preventDefault();
  const saleItems = document.getElementById('saleItems').children;
  if (!saleItems || saleItems.length === 0) { showAlert("لا توجد منتجات للبيع!", "error"); return; }
  let totalProfit = 0;
  const today = new Date().toISOString().slice(0,10);

  for (let i=0;i<saleItems.length;i++){
    const idx = document.getElementById(`saleProduct${i}`)?.value;
    const qty = parseInt(document.getElementById(`saleQty${i}`)?.value,10);
    const price = parseFloat(document.getElementById(`salePrice${i}`)?.value);
    const discount = parseFloat(document.getElementById(`saleDiscount${i}`)?.value) || 0;
    const giftIdx = document.getElementById(`saleGiftProduct${i}`)?.value;
    const giftQty = parseInt(document.getElementById(`saleGiftQty${i}`)?.value,10) || 0;

    if (idx === undefined || !products[parseInt(idx,10)] || isNaN(qty) || qty<1 || isNaN(price) || price<0 || discount<0 || giftQty<0) {
      showAlert("يرجى إدخال بيانات صحيحة!", "error"); return;
    }
    if (products[parseInt(idx,10)].qty < qty) { showAlert(`لا توجد كمية كافية في المخزون من ${products[parseInt(idx,10)].name}!`, "error"); return; }
    if (giftIdx !== "" && products[parseInt(giftIdx,10)] && products[parseInt(giftIdx,10)].qty < giftQty) {
      showAlert(`لا توجد كمية كافية للهدية من ${products[parseInt(giftIdx,10)].name}!`, "error"); return;
    }
  }

  for (let i=0;i<saleItems.length;i++){
    const idx = document.getElementById(`saleProduct${i}`).value;
    const qty = parseInt(document.getElementById(`saleQty${i}`).value,10);
    const price = parseFloat(document.getElementById(`salePrice${i}`).value);
    const discount = parseFloat(document.getElementById(`saleDiscount${i}`).value) || 0;
    const giftIdx = document.getElementById(`saleGiftProduct${i}`).value;
    const giftQty = parseInt(document.getElementById(`saleGiftQty${i}`).value,10) || 0;

    products[parseInt(idx,10)].qty -= qty;
    if (giftIdx !== "" && products[parseInt(giftIdx,10)]) products[parseInt(giftIdx,10)].qty -= giftQty;

    const totalPrice = (price * qty) - discount;
    const costPrice = (products[parseInt(idx,10)].costPrice || 0) * qty;
    const profit = totalPrice - costPrice;
    totalProfit += profit;

    transactions.push({
      date: today, type: "بيع", product: products[parseInt(idx,10)].name, qty,
      price: Math.round(totalPrice), totalPrice: Math.round(totalPrice),
      profit: Math.round(profit), discount, gift: giftIdx !== "" ? products[parseInt(giftIdx,10)].name : "", giftQty
    });
  }

  let weekStr = getCurrentWeek();
  let week = weeklyProfit.find(w=>w.week===weekStr);
  if (!week) weeklyProfit.push({ week: weekStr, profit: Math.round(totalProfit) });
  else week.profit += Math.round(totalProfit);

  closeSaleModal();
  renderProducts(); renderTransactions(); renderProfit(); saveToLocal();
  showAlert("تم تسجيل عملية البيع بنجاح!");
}

// ------------------ أدوات مساعدة ------------------
function getCurrentWeek() {
  const today = new Date();
  const day = today.getDay();
  const diffToStart = day === 0 ? 0 : day;
  const start = new Date(today);
  start.setDate(today.getDate() - diffToStart);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const s = start.toISOString().slice(0,10);
  const e = end.toISOString().slice(0,10);
  return `${s} إلى ${e}`;
}

function downloadData() {
  const data = { products, transactions, weeklyProfit, damagedItems };
  const blob = new Blob([JSON.stringify(data,null,2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = "slash-data.json"; a.click();
  URL.revokeObjectURL(url);
  showAlert("تم حفظ السجلات بنجاح!");
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      products = data.products || [];
      transactions = data.transactions || [];
      weeklyProfit = data.weeklyProfit || [];
      damagedItems = data.damagedItems || [];
      renderProducts(); renderTransactions(); renderProfit(); renderDamagedStats(); renderSalesStats(); saveToLocal();
      showAlert("تم استيراد البيانات بنجاح!");
    } catch (error) { console.error(error); showAlert("ملف غير صالح!", "error"); }
  };
  reader.readAsText(file);
}

function saveToLocal() {
  localStorage.setItem('slashData', JSON.stringify({ products, transactions, weeklyProfit, damagedItems, bundles }));
}

function clearTransactions() {
  if (!confirm('هل أنت متأكد من تصفية سجل البيع والشراء بالكامل؟')) return;
  transactions = []; renderTransactions(); saveToLocal(); showAlert("تم تصفية السجل!");
}

// ------------------ ميزة جديدة: إجمالي تكلفة المخزون ------------------
// تحسب لكل منتج: costPrice * qty ثم تجمع النتائج.
// تعرض النتيجة وتقدم خيار تصدير تقرير مفصل PDF (name, qty, costPrice, total)
function calculateInventoryCost() {
  let total = 0;
  const rows = products
    .filter(p => p.status === "بالمخزن") // فقط البضائع بالمخزن
    .map(p => {
      const itemTotal = (p.costPrice || 0) * (p.qty || 0);
      total += itemTotal;
      return [p.name, p.qty || 0, p.costPrice || 0, itemTotal];
    });
  return { total, rows };
}


function showInventoryCost() {
  const { total, rows } = calculateInventoryCost();
  const formatted = Number(total).toLocaleString('en-US'); // تنسيق أرقام مع فواصل آلاف
  const msg = `💰 إجمالي السعر الأصلي للبضائع بالمخزن: ${formatted} د.ع`;
  if (confirm(`${msg}\n\nهل تريد تصدير تقرير مفصل (PDF)؟`)) {
    // جدول رؤوس: الاسم - الكمية - السعر الأصلي للقطعة - المجموع
    const headers = ['اسم البضاعة', 'الكمية', 'السعر الأصلي', 'الإجمالي (قيمة)'];
    const rowsForPdf = rows.map(r => r.map(c => c));
    // حاول استخدام jsPDF مع Amiri إن وُجد، وإلا افتح نافذة الطباعة
    if (tryJsPdfWithAmiri('تقرير تكلفة المخزون', headers, rowsForPdf, 'تقرير_تكلفة_المخزون.pdf')) {
      showAlert("تم تنزيل تقرير تكلفة المخزون (PDF) بنجاح!");
      return;
    }
    printHtmlAsPdf('تقرير تكلفة المخزون', headers, rowsForPdf, 'تقرير_تكلفة_المخزون.pdf');
    showAlert("تم فتح نافذة الطباعة (لحفظ PDF).");
  } else {
    showAlert(msg);
  }
}

// ------------------ إدارة البكجات (العروض) ------------------

function renderBundles() {
  const container = document.getElementById('bundlesList');
  if (!container) return;
  if (bundles.length === 0) {
    container.innerHTML = "<p class='text-gray-500 text-center'>لا توجد بكجات حالياً.</p>";
    return;
  }

  container.innerHTML = '';
  bundles.forEach((b, i) => {
    const itemNames = b.items.map(it => `${products[it.productIndex]?.name || 'غير معروف'} (${it.qty})`).join(' + ');
    const div = document.createElement('div');
    div.className = "p-3 border rounded bg-white shadow flex flex-col gap-2";
    div.innerHTML = `
      <h3 class="font-bold text-lg text-yellow-700">🎁 ${b.name}</h3>
      <p>يتضمن: ${itemNames}</p>
      <p>سعر البكج: <span class="font-semibold">${b.bundlePrice} د.ع</span></p>
      <div class="flex gap-2 flex-wrap mt-2">
  <button onclick="sellBundle(${i})" class="bg-green-600 text-white px-2 py-1 rounded text-sm">بيع هذا البكج</button>
  <button onclick="returnBundle(${i})" class="bg-yellow-600 text-white px-2 py-1 rounded text-sm">استرجاع بكج</button>
  <button onclick="deleteBundle(${i})" class="bg-red-600 text-white px-2 py-1 rounded text-sm">حذف</button>
</div>
    `;
    container.appendChild(div);
  });
}

function openBundleModal() {
  const selectOptions = products.map((p,i)=>`<option value="${i}">${p.name} (متوفر: ${p.qty})</option>`).join('');
  document.getElementById('bundleItems').innerHTML = `
    <div class="bundle-item flex gap-2 mb-2">
      <select class="border rounded px-2 py-1 w-2/3">${selectOptions}</select>
      <input type="number" class="border rounded px-2 py-1 w-1/3" placeholder="الكمية" min="1" value="1">
    </div>
  `;
  document.getElementById('bundleModal').classList.remove('hidden');
}

function addBundleItem() {
  const selectOptions = products.map((p,i)=>`<option value="${i}">${p.name} (متوفر: ${p.qty})</option>`).join('');
  const div = document.createElement('div');
  div.className = "bundle-item flex gap-2 mb-2";
  div.innerHTML = `
    <select class="border rounded px-2 py-1 w-2/3">${selectOptions}</select>
    <input type="number" class="border rounded px-2 py-1 w-1/3" placeholder="الكمية" min="1" value="1">
  `;
  document.getElementById('bundleItems').appendChild(div);
}

function saveBundle(e) {
  e.preventDefault();
  const name = document.getElementById('bundleName').value.trim();
  const price = parseFloat(document.getElementById('bundlePrice').value);
  const itemDivs = document.querySelectorAll('#bundleItems .bundle-item');

  if (!name || isNaN(price) || price <= 0 || itemDivs.length === 0) {
    showAlert("يرجى إدخال بيانات صحيحة!", "error");
    return;
  }

  const items = Array.from(itemDivs).map(div => {
    const select = div.querySelector('select');
    const input = div.querySelector('input');
    return { productIndex: parseInt(select.value,10), qty: parseInt(input.value,10) };
  });

  bundles.push({ name, items, bundlePrice: price });
  saveToLocal();
  renderBundles();
  closeBundleModal();
  showAlert("تم إضافة البكج بنجاح!");
}

function closeBundleModal() {
  document.getElementById('bundleModal').classList.add('hidden');
}

function deleteBundle(i) {
  if (!confirm("هل تريد حذف هذا البكج؟")) return;
  bundles.splice(i,1);
  saveToLocal();
  renderBundles();
  showAlert("تم حذف البكج!");
}

function sellBundle(i) {
  const b = bundles[i];
  if (!b) return;
  // تحقق من توفر الكميات
  for (const it of b.items) {
    const prod = products[it.productIndex];
    if (!prod || prod.qty < it.qty) {
      showAlert(`الكمية غير كافية في "${prod?.name || 'منتج مجهول'}"!`, "error");
      return;
    }
  }
function returnBundle(i) {
  function returnBundle(i) {
  const b = bundles[i];
  if (!b) {
    showAlert("البكج غير موجود!", "error");
    return;
  }

  // رسالة تأكيد
  const confirmMsg = `هل أنت متأكد من استرجاع "${b.name}" ؟\nسيتم إعادة كميات المنتجات للمخزون.`;
  if (!confirm(confirmMsg)) return;

  // إعادة الكميات للمخزون
  let totalCost = 0;
  b.items.forEach(it => {
    const prod = products[it.productIndex];
    if (prod) {
      prod.qty += it.qty;
      totalCost += (prod.costPrice || 0) * it.qty;
    }
  });

  const today = new Date().toISOString().slice(0, 10);
  const profit = -(b.bundlePrice - totalCost); // سالب لأن الاسترجاع يخسر الربح

  // إضافة سجل جديد في سجل المعاملات
  transactions.push({
    date: today,
    type: "استرجاع بكج",
    product: `بكج: ${b.name}`,
    qty: 1,
    price: -b.bundlePrice,
    totalPrice: -b.bundlePrice,
    profit: profit
  });

  // تعديل الربح الأسبوعي إن وجد
  const weekStr = getCurrentWeek();
  const week = weeklyProfit.find(w => w.week === weekStr);
  if (week) week.profit += profit; // يخصم من الربح الإجمالي

  // تحديث الواجهة
  saveToLocal();
  renderProducts();
  renderTransactions();
  renderProfit();
  showAlert(`✅ تم استرجاع "${b.name}" وإعادة الكميات إلى المخزون.`);
}


  // إعادة الكميات للمخزون
  let totalCost = 0;
  b.items.forEach(it => {
    const prod = products[it.productIndex];
    if (prod) {
      prod.qty += it.qty;
      totalCost += (prod.costPrice || 0) * it.qty;
    }
  });

  const today = new Date().toISOString().slice(0,10);
  const profit = -(b.bundlePrice - totalCost); // عكس الربح لأنّه استرجاع

  // إضافة سجل استرجاع
  transactions.push({
    date: today,
    type: "استرجاع بكج",
    product: `بكج: ${b.name}`,
    qty: 1,
    price: -b.bundlePrice,
    totalPrice: -b.bundlePrice,
    profit: profit
  });

  // تعديل الربح الأسبوعي
  const weekStr = getCurrentWeek();
  const week = weeklyProfit.find(w => w.week === weekStr);
  if (week) week.profit += profit; // يطرح الربح من الإجمالي

  saveToLocal();
  renderProducts();
  renderTransactions();
  renderProfit();
  showAlert(`✅ تم استرجاع "${b.name}" وإعادة الكميات إلى المخزون.`);
}

  // خصم الكميات
  let totalCost = 0;
  b.items.forEach(it => {
    const prod = products[it.productIndex];
    prod.qty -= it.qty;
    totalCost += (prod.costPrice || 0) * it.qty;
  });

  const profit = b.bundlePrice - totalCost;
  const today = new Date().toISOString().slice(0,10);
  transactions.push({
    date: today,
    type: "بيع",
    product: `بكج: ${b.name}`,
    qty: 1,
    price: b.bundlePrice,
    totalPrice: b.bundlePrice,
    profit: profit
  });

  // تحديث الربح الأسبوعي
  const weekStr = getCurrentWeek();
  let week = weeklyProfit.find(w => w.week === weekStr);
  if (!week) weeklyProfit.push({ week: weekStr, profit });
  else week.profit += profit;

  saveToLocal();
  renderProducts();
  renderTransactions();
  renderProfit();
  showAlert(`تم بيع "${b.name}" بنجاح!`);
}

// ------------------ تصدير خاص بتكلفة المخزون (بديل مباشر لو أردت) ------------------
// (لاستدعاء مباشرة بدون نافذة تأكيد)
// function exportInventoryCostPDF() { const { rows } = calculateInventoryCost(); const headers = ['اسم البضاعة','الكمية','السعر الأصلي','الإجمالي']; if (tryJsPdfWithAmiri('تقرير تكلفة المخزون', headers, rows, 'تقرير_تكلفة_المخزون.pdf')) return; printHtmlAsPdf('تقرير تكلفة المخزون', headers, rows, 'تقرير_تكلفة_المخزون.pdf'); }

// ------------------ تصدير إحصائيات المبيعات وقطع التالفة موجودان أعلاه ------------------

// ------------------ أخيراً: تنشيط الدوال الضرورية عند التحميل ------------------
// (تم ربطها في DOMContentLoaded عند أعلى الملف)