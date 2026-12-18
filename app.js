const STORE = "paisatrack_transactions";
const form = document.getElementById("entryForm");
const rows = document.getElementById("transactionRows");
let transactions = loadTransactions();
let chart;

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORE, JSON.stringify(transactions));
}

function rupees(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2
  }).format(value);
}

function safe(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
}

function updateSummary() {
  const income = transactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);
  const expenses = transactions
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  document.getElementById("income").textContent = rupees(income);
  document.getElementById("expenses").textContent = rupees(expenses);
  document.getElementById("balance").textContent = rupees(income - expenses);
}

function displayDate(value) {
  return new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  });
}

function showTransactions() {
  const searchText = document.getElementById("search").value.toLowerCase().trim();
  const selectedType = document.getElementById("filter").value;

  const shown = transactions
    .filter(item => selectedType === "all" || item.type === selectedType)
    .filter(item => (item.description + " " + item.category).toLowerCase().includes(searchText))
    .sort((a, b) => b.date.localeCompare(a.date));

  rows.innerHTML = "";
  document.getElementById("emptyMessage").classList.toggle("hide", shown.length > 0);

  shown.forEach(item => {
    const income = item.type === "income";
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${safe(item.description)}</td>
      <td><span class="tag">${safe(item.category)}</span></td>
      <td>${displayDate(item.date)}</td>
      <td>${income ? "Money in" : "Money out"}</td>
      <td class="amount ${income ? "incomeAmount" : "expenseAmount"}">${income ? "+" : "−"}${rupees(item.amount)}</td>
      <td>
        <button class="rowButton" data-action="edit" data-id="${item.id}">Edit</button>
        <button class="rowButton delete" data-action="delete" data-id="${item.id}">Delete</button>
      </td>`;
    rows.appendChild(row);
  });
}

function showChart() {
  const totals = {};
  transactions.forEach(item => {
    if (item.type === "expense") {
      totals[item.category] = (totals[item.category] || 0) + item.amount;
    }
  });

  const labels = Object.keys(totals);
  document.getElementById("chartHint").classList.toggle("hide", labels.length > 0);
  if (chart) chart.destroy();
  if (!labels.length || typeof Chart === "undefined") return;

  chart = new Chart(document.getElementById("spendingChart"), {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data: Object.values(totals),
        backgroundColor: ["#6558a6","#27845e","#e5a34b","#c45c59","#5793bd","#9a79bd","#83a99a","#d18ca9","#929b8d"],
        borderWidth: 3,
        borderColor: "#fff"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, padding: 14 } } }
    }
  });
}

function refresh() {
  updateSummary();
  showTransactions();
  showChart();
}

function resetForm() {
  form.reset();
  document.getElementById("editId").value = "";
  document.getElementById("date").value = new Date().toISOString().slice(0, 10);
  document.getElementById("formTitle").textContent = "Add a transaction";
  document.getElementById("saveButton").textContent = "Add to my records";
  document.getElementById("cancelEdit").classList.add("hide");
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const description = document.getElementById("description").value.trim();
  const amount = Number(document.getElementById("amount").value);
  const editId = document.getElementById("editId").value;
  const date = document.getElementById("date").value;

  if (!description || !Number.isFinite(amount) || amount <= 0 || !date) {
    alert("Please enter a description, a positive amount and a date.");
    return;
  }

  const record = {
    id: editId || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    description,
    amount,
    type: document.getElementById("type").value,
    category: document.getElementById("category").value,
    date
  };

  if (editId) {
    transactions = transactions.map(item => item.id === editId ? record : item);
  } else {
    transactions.push(record);
  }

  saveTransactions();
  resetForm();
  refresh();
});

rows.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const record = transactions.find(item => item.id === button.dataset.id);
  if (!record) return;

  if (button.dataset.action === "delete") {
    if (!confirm("Delete this transaction?")) return;
    transactions = transactions.filter(item => item.id !== record.id);
    saveTransactions();
    refresh();
  } else {
    document.getElementById("editId").value = record.id;
    document.getElementById("description").value = record.description;
    document.getElementById("amount").value = record.amount;
    document.getElementById("type").value = record.type;
    document.getElementById("category").value = record.category;
    document.getElementById("date").value = record.date;
    document.getElementById("formTitle").textContent = "Edit this transaction";
    document.getElementById("saveButton").textContent = "Save changes";
    document.getElementById("cancelEdit").classList.remove("hide");
    document.getElementById("description").focus();
  }
});

document.getElementById("cancelEdit").addEventListener("click", resetForm);
document.getElementById("search").addEventListener("input", showTransactions);
document.getElementById("filter").addEventListener("change", showTransactions);
document.getElementById("today").textContent = new Date().toLocaleDateString("en-IN", {
  weekday: "short", day: "numeric", month: "short", year: "numeric"
});

resetForm();
refresh();
